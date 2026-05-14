import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import prisma from '@repo/database';
import type { WorkflowCompletionEnvelope } from '@repo/lib/gentic/wm';
import { applyRedisStreamCompletionEnvelope } from '@/lib/wm-apply-completion';

/**
 * **W18 / S2** — Redis at-least-once replay: same completion stream entry id must not append twice
 * or corrupt **`parallelMap`** join state (Supabase is source of truth; join path re-invokes safely on duplicate).
 *
 * Requires **`DATABASE_URL`** (Postgres) and **`WM_REPLAY_INTEGRATION=1`**. Skipped in default CI.
 */
const run = process.env.WM_REPLAY_INTEGRATION === '1' && Boolean(process.env.DATABASE_URL?.trim());

type Created = { definitionId: string; instanceId: string };
const createdResources: Created[] = [];

afterAll(async () => {
  for (const { instanceId, definitionId } of createdResources) {
    await prisma.askableWmTransition.deleteMany({ where: { instanceId } });
    await prisma.askableWmInstance.deleteMany({ where: { id: instanceId } });
    await prisma.askableWmDefinition.delete({ where: { id: definitionId } }).catch(() => undefined);
  }
  createdResources.length = 0;
});

async function seedParallelMapTwoShardInstance(): Promise<{
  tenantId: string;
  instanceId: string;
  stepId: string;
  shardA: () => WorkflowCompletionEnvelope;
  shardB: () => WorkflowCompletionEnvelope;
}> {
  const tenantId = `wmW18Replay_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const definitionKey = 'w18.parallel.replay';
  const definitionVersion = `v-${randomUUID().slice(0, 8)}`;
  const stepId = 'map_step';

  const compiledGraphJson = {
    schemaVersion: 1 as const,
    compilerVersion: 'w18-replay-test',
    inputFormat: 'text' as const,
    steps: [
      {
        stepId,
        order: 0,
        kind: 'parallelMap' as const,
        parallelMap: { maxShards: 2, joinPolicy: 'all_succeeded' as const },
      },
    ],
  };

  const def = await prisma.askableWmDefinition.create({
    data: {
      tenantId,
      definitionKey,
      definitionVersion,
      workflowClass: 'TENANT',
      compiledGraphJson,
      status: 'PUBLISHED',
      policySnapshotHash: '',
    },
  });

  const inst = await prisma.askableWmInstance.create({
    data: {
      tenantId,
      definitionKey,
      definitionVersion,
      status: 'RUNNING',
      currentStepId: stepId,
      correlationId: randomUUID(),
    },
  });

  createdResources.push({ definitionId: def.id, instanceId: inst.id });

  const shardA = (): WorkflowCompletionEnvelope => ({
    schemaVersion: 1,
    type: 'STEP_SHARD_COMPLETED',
    tenantId,
    instanceId: inst.id,
    stepId,
    shardId: 'shard-a',
    correlationId: 'w18-replay',
    status: 'succeeded',
  });

  const shardB = (): WorkflowCompletionEnvelope => ({
    schemaVersion: 1,
    type: 'STEP_SHARD_COMPLETED',
    tenantId,
    instanceId: inst.id,
    stepId,
    shardId: 'shard-b',
    correlationId: 'w18-replay',
    status: 'succeeded',
  });

  return { tenantId, instanceId: inst.id, stepId, shardA, shardB };
}

describe.skipIf(!run)('W18 replay — parallelMap join survives duplicate Redis envelope', () => {
  it('second application of same stream id after join does not double JOIN_SATISFIED or WORKFLOW_COMPLETED', async () => {
    const { instanceId, stepId, shardA, shardB } = await seedParallelMapTwoShardInstance();

    const r1 = await applyRedisStreamCompletionEnvelope('1700000000000-0', shardA());
    expect(r1.kind).toBe('applied');
    if (r1.kind !== 'applied') throw new Error('expected applied');
    expect(r1.parallelMapJoin?.action).toBe('join_pending');

    const r2 = await applyRedisStreamCompletionEnvelope('1700000000001-0', shardB());
    expect(r2.kind).toBe('applied');
    if (r2.kind !== 'applied') throw new Error('expected applied');
    expect(r2.parallelMapJoin?.action).toBe('joined');

    expect(
      await prisma.askableWmTransition.count({ where: { instanceId, type: 'JOIN_SATISFIED', stepId } }),
    ).toBe(1);
    expect(await prisma.askableWmTransition.count({ where: { instanceId, type: 'WORKFLOW_COMPLETED' } })).toBe(1);

    const replay = await applyRedisStreamCompletionEnvelope('1700000000000-0', shardA());
    expect(replay.kind).toBe('applied');
    if (replay.kind !== 'applied') throw new Error('expected applied');
    expect(replay.parallelMapJoin?.action).toBe('skipped');
    if (replay.parallelMapJoin?.action === 'skipped') {
      expect(replay.parallelMapJoin.reason).toBe('join_already_recorded');
    }

    expect(
      await prisma.askableWmTransition.count({ where: { instanceId, type: 'JOIN_SATISFIED', stepId } }),
    ).toBe(1);
    expect(await prisma.askableWmTransition.count({ where: { instanceId, type: 'WORKFLOW_COMPLETED' } })).toBe(1);
    expect(
      await prisma.askableWmTransition.count({ where: { instanceId, type: 'STEP_SHARD_COMPLETED', stepId } }),
    ).toBe(2);
  });

  it('replay same stream id before join completes still reaches single JOIN after second shard', async () => {
    const { instanceId, stepId, shardA, shardB } = await seedParallelMapTwoShardInstance();

    const first = await applyRedisStreamCompletionEnvelope('1800000000000-0', shardA());
    expect(first.kind).toBe('applied');
    if (first.kind !== 'applied') throw new Error('expected applied');
    expect(first.parallelMapJoin?.action).toBe('join_pending');

    const replaySame = await applyRedisStreamCompletionEnvelope('1800000000000-0', shardA());
    expect(replaySame.kind).toBe('applied');
    if (replaySame.kind !== 'applied') throw new Error('expected applied');
    expect(replaySame.parallelMapJoin?.action).toBe('join_pending');

    const secondShard = await applyRedisStreamCompletionEnvelope('1800000000001-0', shardB());
    expect(secondShard.kind).toBe('applied');
    if (secondShard.kind !== 'applied') throw new Error('expected applied');
    expect(secondShard.parallelMapJoin?.action).toBe('joined');

    expect(
      await prisma.askableWmTransition.count({ where: { instanceId, type: 'JOIN_SATISFIED', stepId } }),
    ).toBe(1);
    expect(await prisma.askableWmTransition.count({ where: { instanceId, type: 'WORKFLOW_COMPLETED' } })).toBe(1);
    expect(
      await prisma.askableWmTransition.count({ where: { instanceId, type: 'STEP_SHARD_COMPLETED', stepId } }),
    ).toBe(2);
  });
});
