import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import prisma from '@repo/database';
import {
  ackWmCompletionMessages,
  createWmRedisClient,
  ensureWmCompletionConsumerGroup,
  workflowCompletionEnvelopeSchema,
  type WmCompletionStreamEntry,
  type WorkflowCompletionEnvelope,
} from '@repo/lib/gentic/wm';
import { applyRedisStreamCompletionEnvelope } from '@/lib/wm-apply-completion';

type WmRedis = ReturnType<typeof createWmRedisClient>;

/**
 * **W18 / S2** — Redis at-least-once replay: same completion stream entry id must not append twice
 * or corrupt **`parallelMap`** join state (Supabase is source of truth; join path re-invokes safely on duplicate).
 * Covers: **`parallelMap`** replay (after join, before join, three-shard order, same **`redisStreamId`**),
 * **`STEP_COMPLETED`** / **`STEP_FAILED`** **`redisStreamId`** dedupe (no double advance / terminal corruption),
 * and **isolated-stream XREADGROUP + XACK** (including PEL **`0`**) matching **`completion-consumer/tick`**.
 *
 * Requires **`DATABASE_URL`** (Postgres) and **`WM_REPLAY_INTEGRATION=1`**. Skipped in default CI.
 * Redis harness additionally requires **`WORKFLOW_MANAGER_REDIS_URL`**.
 */
const run = process.env.WM_REPLAY_INTEGRATION === '1' && Boolean(process.env.DATABASE_URL?.trim());
const runRedisHarness =
  run && Boolean(process.env.WORKFLOW_MANAGER_REDIS_URL?.trim());

function parseXreadGroupCompletionEntries(res: unknown): WmCompletionStreamEntry[] {
  const entries: WmCompletionStreamEntry[] = [];
  if (!Array.isArray(res)) return entries;
  for (const streamChunk of res) {
    if (!Array.isArray(streamChunk) || streamChunk.length < 2) continue;
    const messages = streamChunk[1] as unknown;
    if (!Array.isArray(messages)) continue;
    for (const msg of messages) {
      if (!Array.isArray(msg) || msg.length < 2) continue;
      const id = String(msg[0]);
      const flat = msg[1] as unknown;
      if (!Array.isArray(flat)) continue;
      const map: Record<string, string> = {};
      for (let i = 0; i < flat.length; i += 2) {
        map[String(flat[i])] = String(flat[i + 1] ?? '');
      }
      const rawJson = map.json;
      if (!rawJson) continue;
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        continue;
      }
      const parsedEnvelope = workflowCompletionEnvelopeSchema.safeParse(parsed);
      if (!parsedEnvelope.success) continue;
      entries.push({ id, envelope: parsedEnvelope.data });
    }
  }
  return entries;
}

async function xreadCompletionGroup(
  redis: WmRedis,
  streamKey: string,
  groupName: string,
  consumerName: string,
  streamPos: '>' | '0',
  count: number,
  blockMs: number,
): Promise<WmCompletionStreamEntry[]> {
  await ensureWmCompletionConsumerGroup(redis, streamKey, groupName);
  const res = (await redis.xreadgroup(
    'GROUP',
    groupName,
    consumerName,
    'COUNT',
    String(count),
    'BLOCK',
    String(blockMs),
    'STREAMS',
    streamKey,
    streamPos,
  )) as unknown;
  return parseXreadGroupCompletionEntries(res);
}

async function xaddCompletionJson(redis: WmRedis, streamKey: string, envelope: WorkflowCompletionEnvelope): Promise<string> {
  const id = await redis.xadd(streamKey, '*', 'json', JSON.stringify(envelope));
  if (!id) throw new Error('WM_W18_XADD_EMPTY');
  return id;
}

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

async function seedParallelMapThreeShardInstance(): Promise<{
  tenantId: string;
  instanceId: string;
  stepId: string;
  shard: (shardId: string) => WorkflowCompletionEnvelope;
}> {
  const tenantId = `wmW18Replay_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const definitionKey = 'w18.parallel.replay.3';
  const definitionVersion = `v-${randomUUID().slice(0, 8)}`;
  const stepId = 'map_step_three';

  const compiledGraphJson = {
    schemaVersion: 1 as const,
    compilerVersion: 'w18-replay-test',
    inputFormat: 'text' as const,
    steps: [
      {
        stepId,
        order: 0,
        kind: 'parallelMap' as const,
        parallelMap: { maxShards: 3, joinPolicy: 'all_succeeded' as const },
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

  const shard = (shardId: string): WorkflowCompletionEnvelope => ({
    schemaVersion: 1,
    type: 'STEP_SHARD_COMPLETED',
    tenantId,
    instanceId: inst.id,
    stepId,
    shardId,
    correlationId: 'w18-replay-3',
    status: 'succeeded',
  });

  return { tenantId, instanceId: inst.id, stepId, shard };
}

async function seedSequentialSingleStepInstance(): Promise<{
  tenantId: string;
  instanceId: string;
  stepId: string;
  stepCompleted: () => WorkflowCompletionEnvelope;
  stepFailed: () => WorkflowCompletionEnvelope;
}> {
  const tenantId = `wmW18Replay_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const definitionKey = 'w18.sequential.replay';
  const definitionVersion = `v-${randomUUID().slice(0, 8)}`;
  const stepId = 'seq_step_one';

  const compiledGraphJson = {
    schemaVersion: 1 as const,
    compilerVersion: 'w18-replay-test',
    inputFormat: 'text' as const,
    steps: [{ stepId, order: 0, kind: 'sequential' as const }],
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

  const stepCompleted = (): WorkflowCompletionEnvelope => ({
    schemaVersion: 1,
    type: 'STEP_COMPLETED',
    tenantId,
    instanceId: inst.id,
    stepId,
    status: 'succeeded',
    correlationId: 'w18-seq',
  });

  const stepFailed = (): WorkflowCompletionEnvelope => ({
    schemaVersion: 1,
    type: 'STEP_FAILED',
    tenantId,
    instanceId: inst.id,
    stepId,
    correlationId: 'w18-seq-fail',
  });

  return { tenantId, instanceId: inst.id, stepId, stepCompleted, stepFailed };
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

  it('three-shard parallelMap joins once after third shard regardless of delivery order', async () => {
    const { instanceId, stepId, shard } = await seedParallelMapThreeShardInstance();

    const rMiddle = await applyRedisStreamCompletionEnvelope('1900000000001-0', shard('shard-b'));
    expect(rMiddle.kind).toBe('applied');
    if (rMiddle.kind !== 'applied') throw new Error('expected applied');
    expect(rMiddle.parallelMapJoin?.action).toBe('join_pending');

    const rFirst = await applyRedisStreamCompletionEnvelope('1900000000000-0', shard('shard-a'));
    expect(rFirst.kind).toBe('applied');
    if (rFirst.kind !== 'applied') throw new Error('expected applied');
    expect(rFirst.parallelMapJoin?.action).toBe('join_pending');

    const rLast = await applyRedisStreamCompletionEnvelope('1900000000002-0', shard('shard-c'));
    expect(rLast.kind).toBe('applied');
    if (rLast.kind !== 'applied') throw new Error('expected applied');
    expect(rLast.parallelMapJoin?.action).toBe('joined');

    expect(
      await prisma.askableWmTransition.count({ where: { instanceId, type: 'JOIN_SATISFIED', stepId } }),
    ).toBe(1);
    expect(await prisma.askableWmTransition.count({ where: { instanceId, type: 'WORKFLOW_COMPLETED' } })).toBe(1);
    expect(
      await prisma.askableWmTransition.count({ where: { instanceId, type: 'STEP_SHARD_COMPLETED', stepId } }),
    ).toBe(3);
  });

  it('replay same redisStreamId for a shard before join does not append twice; join still completes', async () => {
    const { instanceId, stepId, shardA, shardB } = await seedParallelMapTwoShardInstance();
    const streamA = '2000000000000-0';

    const first = await applyRedisStreamCompletionEnvelope(streamA, shardA());
    expect(first.kind).toBe('applied');
    if (first.kind !== 'applied') throw new Error('expected applied');
    expect(first.parallelMapJoin?.action).toBe('join_pending');

    const replaySameId = await applyRedisStreamCompletionEnvelope(streamA, shardA());
    expect(replaySameId.kind).toBe('applied');
    if (replaySameId.kind !== 'applied') throw new Error('expected applied');
    expect(replaySameId.parallelMapJoin?.action).toBe('join_pending');

    expect(
      await prisma.askableWmTransition.count({ where: { instanceId, type: 'STEP_SHARD_COMPLETED', stepId } }),
    ).toBe(1);

    const secondShard = await applyRedisStreamCompletionEnvelope('2000000000001-0', shardB());
    expect(secondShard.kind).toBe('applied');
    if (secondShard.kind !== 'applied') throw new Error('expected applied');
    expect(secondShard.parallelMapJoin?.action).toBe('joined');

    expect(
      await prisma.askableWmTransition.count({ where: { instanceId, type: 'JOIN_SATISFIED', stepId } }),
    ).toBe(1);
    expect(
      await prisma.askableWmTransition.count({ where: { instanceId, type: 'STEP_SHARD_COMPLETED', stepId } }),
    ).toBe(2);
  });
});

describe.skipIf(!run)('W18 replay — sequential STEP_COMPLETED / STEP_FAILED redisStreamId dedupe', () => {
  it('replay same redisStreamId after successful STEP_COMPLETED returns duplicate; single WORKFLOW_COMPLETED', async () => {
    const { instanceId, stepId, stepCompleted } = await seedSequentialSingleStepInstance();
    const streamId = '2100000000000-0';

    const first = await applyRedisStreamCompletionEnvelope(streamId, stepCompleted());
    expect(first.kind).toBe('applied');
    if (first.kind !== 'applied') throw new Error('expected applied');

    const instAfter = await prisma.askableWmInstance.findFirst({ where: { id: instanceId } });
    expect(instAfter?.status).toBe('COMPLETED');

    const replay = await applyRedisStreamCompletionEnvelope(streamId, stepCompleted());
    expect(replay.kind).toBe('duplicate');

    expect(
      await prisma.askableWmTransition.count({ where: { instanceId, type: 'STEP_COMPLETED', stepId } }),
    ).toBe(1);
    expect(await prisma.askableWmTransition.count({ where: { instanceId, type: 'WORKFLOW_COMPLETED' } })).toBe(1);
  });

  it('replay same redisStreamId after STEP_FAILED is idempotent on terminal instance', async () => {
    const { instanceId, stepId, stepFailed } = await seedSequentialSingleStepInstance();
    const streamId = '2200000000000-0';

    const first = await applyRedisStreamCompletionEnvelope(streamId, stepFailed());
    expect(first.kind).toBe('applied');
    if (first.kind !== 'applied') throw new Error('expected applied');
    expect(first.stepFailure?.action).toBe('instance_failed');

    const instFailed = await prisma.askableWmInstance.findFirst({ where: { id: instanceId } });
    expect(instFailed?.status).toBe('FAILED');

    const replay = await applyRedisStreamCompletionEnvelope(streamId, stepFailed());
    expect(replay.kind).toBe('applied');
    if (replay.kind !== 'applied') throw new Error('expected applied');
    expect(replay.stepFailure?.action).toBe('skipped');
    if (replay.stepFailure?.action === 'skipped') {
      expect(replay.stepFailure.reason).toBe('terminal_status');
    }

    expect(
      await prisma.askableWmTransition.count({ where: { instanceId, type: 'STEP_FAILED', stepId } }),
    ).toBe(1);
  });
});

describe.skipIf(!runRedisHarness)('W18 replay — Redis XREADGROUP + XACK (isolated stream)', () => {
  let redis: WmRedis;

  beforeAll(() => {
    const redisUrl = process.env.WORKFLOW_MANAGER_REDIS_URL?.trim();
    if (!redisUrl) throw new Error('WORKFLOW_MANAGER_REDIS_URL required for Redis harness');
    redis = createWmRedisClient(redisUrl);
  });

  afterAll(async () => {
    await redis.quit();
  });

  it('XADD → read > → apply → XACK joins parallelMap using real Redis stream ids', async () => {
    const streamKey = `askable:wm:completion:w18-harness:${randomUUID()}`;
    const groupName = `askable-wm-w18-harness-${randomUUID().replace(/-/g, '').slice(0, 20)}`;
    const consumerName = `w18-c-${randomUUID().slice(0, 8)}`;
    try {
      const { instanceId, stepId, shardA, shardB } = await seedParallelMapTwoShardInstance();
      await xaddCompletionJson(redis, streamKey, shardA());
      await xaddCompletionJson(redis, streamKey, shardB());

      const batch = await xreadCompletionGroup(redis, streamKey, groupName, consumerName, '>', 10, 5000);
      expect(batch.length).toBeGreaterThanOrEqual(2);
      const byShard = new Map(batch.map((e) => [e.envelope.shardId, e] as const));
      const ea = byShard.get('shard-a');
      const eb = byShard.get('shard-b');
      expect(ea).toBeDefined();
      expect(eb).toBeDefined();
      if (!ea || !eb) throw new Error('missing shard stream entries');

      const r1 = await applyRedisStreamCompletionEnvelope(ea.id, ea.envelope);
      expect(r1.kind).toBe('applied');
      if (r1.kind !== 'applied') throw new Error('expected applied');
      expect(r1.parallelMapJoin?.action).toBe('join_pending');

      const r2 = await applyRedisStreamCompletionEnvelope(eb.id, eb.envelope);
      expect(r2.kind).toBe('applied');
      if (r2.kind !== 'applied') throw new Error('expected applied');
      expect(r2.parallelMapJoin?.action).toBe('joined');

      await ackWmCompletionMessages(redis, streamKey, groupName, [ea.id, eb.id]);

      const drain = await xreadCompletionGroup(redis, streamKey, groupName, consumerName, '>', 10, 800);
      expect(drain).toHaveLength(0);

      expect(
        await prisma.askableWmTransition.count({ where: { instanceId, type: 'JOIN_SATISFIED', stepId } }),
      ).toBe(1);
      expect(await prisma.askableWmTransition.count({ where: { instanceId, type: 'WORKFLOW_COMPLETED' } })).toBe(1);
    } finally {
      await redis.del(streamKey).catch(() => undefined);
    }
  });

  it('PEL: read > and apply but omit XACK; XREADGROUP 0 redelivers same id; then ack and complete join', async () => {
    const streamKey = `askable:wm:completion:w18-harness:${randomUUID()}`;
    const groupName = `askable-wm-w18-harness-${randomUUID().replace(/-/g, '').slice(0, 20)}`;
    const consumerName = `w18-c-${randomUUID().slice(0, 8)}`;
    try {
      const { instanceId, stepId, shardA, shardB } = await seedParallelMapTwoShardInstance();
      await xaddCompletionJson(redis, streamKey, shardA());

      const firstRead = await xreadCompletionGroup(redis, streamKey, groupName, consumerName, '>', 10, 5000);
      expect(firstRead).toHaveLength(1);
      const { id: idA, envelope: envA } = firstRead[0]!;

      const a1 = await applyRedisStreamCompletionEnvelope(idA, envA);
      expect(a1.kind).toBe('applied');
      if (a1.kind !== 'applied') throw new Error('expected applied');
      expect(a1.parallelMapJoin?.action).toBe('join_pending');

      const pendingRead = await xreadCompletionGroup(redis, streamKey, groupName, consumerName, '0', 10, 5000);
      expect(pendingRead).toHaveLength(1);
      expect(pendingRead[0]!.id).toBe(idA);

      const a2 = await applyRedisStreamCompletionEnvelope(pendingRead[0]!.id, pendingRead[0]!.envelope);
      expect(a2.kind).toBe('applied');
      if (a2.kind !== 'applied') throw new Error('expected applied');
      expect(a2.parallelMapJoin?.action).toBe('join_pending');

      expect(
        await prisma.askableWmTransition.count({ where: { instanceId, type: 'STEP_SHARD_COMPLETED', stepId } }),
      ).toBe(1);

      await ackWmCompletionMessages(redis, streamKey, groupName, [idA]);

      await xaddCompletionJson(redis, streamKey, shardB());
      const second = await xreadCompletionGroup(redis, streamKey, groupName, consumerName, '>', 10, 5000);
      expect(second).toHaveLength(1);
      const { id: idB, envelope: envB } = second[0]!;

      const b1 = await applyRedisStreamCompletionEnvelope(idB, envB);
      expect(b1.kind).toBe('applied');
      if (b1.kind !== 'applied') throw new Error('expected applied');
      expect(b1.parallelMapJoin?.action).toBe('joined');
      await ackWmCompletionMessages(redis, streamKey, groupName, [idB]);

      expect(
        await prisma.askableWmTransition.count({ where: { instanceId, type: 'JOIN_SATISFIED', stepId } }),
      ).toBe(1);
      expect(await prisma.askableWmTransition.count({ where: { instanceId, type: 'WORKFLOW_COMPLETED' } })).toBe(1);
      expect(
        await prisma.askableWmTransition.count({ where: { instanceId, type: 'STEP_SHARD_COMPLETED', stepId } }),
      ).toBe(2);
    } finally {
      await redis.del(streamKey).catch(() => undefined);
    }
  });

  it('XADD sequential STEP_COMPLETED: real stream id completes workflow once', async () => {
    const streamKey = `askable:wm:completion:w18-harness:${randomUUID()}`;
    const groupName = `askable-wm-w18-harness-${randomUUID().replace(/-/g, '').slice(0, 20)}`;
    const consumerName = `w18-c-${randomUUID().slice(0, 8)}`;
    try {
      const { instanceId, stepId, stepCompleted } = await seedSequentialSingleStepInstance();
      await xaddCompletionJson(redis, streamKey, stepCompleted());

      const read = await xreadCompletionGroup(redis, streamKey, groupName, consumerName, '>', 10, 5000);
      expect(read).toHaveLength(1);
      const { id, envelope } = read[0]!;

      const applied = await applyRedisStreamCompletionEnvelope(id, envelope);
      expect(applied.kind).toBe('applied');
      if (applied.kind !== 'applied') throw new Error('expected applied');

      await ackWmCompletionMessages(redis, streamKey, groupName, [id]);

      const dup = await applyRedisStreamCompletionEnvelope(id, envelope);
      expect(dup.kind).toBe('duplicate');

      const inst = await prisma.askableWmInstance.findFirst({ where: { id: instanceId } });
      expect(inst?.status).toBe('COMPLETED');
      expect(
        await prisma.askableWmTransition.count({ where: { instanceId, type: 'STEP_COMPLETED', stepId } }),
      ).toBe(1);
      expect(await prisma.askableWmTransition.count({ where: { instanceId, type: 'WORKFLOW_COMPLETED' } })).toBe(1);
    } finally {
      await redis.del(streamKey).catch(() => undefined);
    }
  });
});
