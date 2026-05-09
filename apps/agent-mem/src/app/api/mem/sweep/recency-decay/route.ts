import { z } from 'zod';
import {
  DEFAULT_RECENCY_DECAY_CONFIG,
  type RecencyDecayConfig,
} from '@repo/lib/gentic/mem';
import { applyRecencyDecayToNodeIds } from '@/lib/recency-decay-chunk';
import type { MemAuthSuccess } from '@/lib/mem-auth';
import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { getMemRuntime } from '@/lib/mem-runtime';
import { authorizeSweepCron } from '@/lib/sweep-cron-auth';
import { getRedis } from '@/lib/redis';
import {
  clearSweepProgress,
  loadSweepProgress,
  saveLastSweepRun,
  saveSweepProgress,
  sweepUniverseSignature,
} from '@/lib/sweep-checkpoint-redis';
import { enqueueRecencySweepCompleted } from '@/lib/workflow-stub';

const bodySchema = z.object({
  userId: z.string().min(1),
  maxNodes: z.number().int().min(1).max(50_000).optional(),
  batchSize: z.number().int().min(1).max(500).optional(),
  halfLifeHours: z.number().positive().max(24 * 365).optional(),
  minRecencyScore: z.number().positive().max(1).optional(),
  anchorField: z.enum(['updatedAt', 'eventTime']).optional(),
  /** When true, persist cursor between requests and cap work per POST by **`nodesBudget`**. Completion fires webhook/checkpoint once. */
  incremental: z.boolean().optional(),
  nodesBudget: z.number().int().min(1).max(5000).optional(),
  /** Drop saved incremental cursor without running decay (recovery / operator escape hatch). */
  abandonIncremental: z.boolean().optional(),
});

/**
 * Debug / operator sweep: apply half-life recency decay over all nodes for **`X-Tenant-Id` + `userId`**.
 * Optional **`AGENT_MEM_SWEEP_CRON_SECRET`**: **`Authorization: Bearer`** may equal that secret (job runners) instead of **`AGENT_MEM_API_TOKEN`** + **`mem:sweep`**.
 * Workflow Manager should call the same library ops on system nodes; this route is a Phase 1 escape hatch.
 */
export async function POST(request: Request): Promise<Response> {
  const cron = authorizeSweepCron(request);
  if (cron.used && 'failure' in cron) return cron.failure;

  let auth: MemAuthSuccess;
  if (cron.used && 'auth' in cron) {
    auth = cron.auth;
  } else {
    const a = requireMemRequestAuth(request);
    if ('response' in a) return a.response;
    const forbidden = requireMemScopes(a, [MEM_SCOPE.SWEEP]);
    if (forbidden) return forbidden;
    auth = a;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const redis = getRedis();

  if (parsed.data.abandonIncremental) {
    await clearSweepProgress(redis, auth.tenantId, parsed.data.userId);
    return Response.json({ abandoned: true, sweepKey: 'recency_decay:v1' });
  }

  const maxNodes = parsed.data.maxNodes ?? 5000;
  const batchSize = parsed.data.batchSize ?? 100;
  const cfg: RecencyDecayConfig = {
    halfLifeHours: parsed.data.halfLifeHours ?? DEFAULT_RECENCY_DECAY_CONFIG.halfLifeHours,
    minRecencyScore: parsed.data.minRecencyScore ?? DEFAULT_RECENCY_DECAY_CONFIG.minRecencyScore,
    anchorField: parsed.data.anchorField ?? DEFAULT_RECENCY_DECAY_CONFIG.anchorField,
  };

  const { repo } = getMemRuntime();
  const asOfMs = Date.now();
  const asOfIso = new Date(asOfMs).toISOString();
  const userId = parsed.data.userId;

  let universe = [...(await repo.listNodeIdsForUser(auth.tenantId, userId))].sort();
  if (universe.length > maxNodes) {
    universe = universe.slice(0, maxNodes);
  }

  const universeSignature = sweepUniverseSignature(universe);

  if (parsed.data.incremental) {
    const nodesBudget = parsed.data.nodesBudget ?? 500;

    const progress = await loadSweepProgress(redis, auth.tenantId, userId);
    let offset = 0;
    let cumulativeExamined = 0;
    let cumulativeUpdated = 0;
    let startedAtIso = asOfIso;

    const resumeOk =
      progress &&
      progress.universeSignature === universeSignature &&
      progress.cappedToMaxNodes === maxNodes;

    if (resumeOk && progress) {
      offset = Math.min(progress.offset, universe.length);
      cumulativeExamined = progress.cumulativeExamined;
      cumulativeUpdated = progress.cumulativeUpdated;
      startedAtIso = progress.startedAtIso;
    } else if (progress && !resumeOk) {
      await clearSweepProgress(redis, auth.tenantId, userId);
    }

    const slice = universe.slice(offset, offset + nodesBudget);
    const chunk = await applyRecencyDecayToNodeIds({
      repo,
      tenantId: auth.tenantId,
      nodeIds: slice,
      batchSize,
      asOfMs,
      cfg,
    });

    cumulativeExamined += chunk.examinedCount;
    cumulativeUpdated += chunk.updatedCount;
    const nextOffset = offset + slice.length;
    const finished = nextOffset >= universe.length || universe.length === 0;

    if (!finished) {
      await saveSweepProgress(redis, {
        sweepKey: 'recency_decay:v1',
        tenantId: auth.tenantId,
        userId,
        offset: nextOffset,
        universeSignature,
        cappedToMaxNodes: maxNodes,
        cumulativeExamined,
        cumulativeUpdated,
        startedAtIso,
        updatedAtIso: asOfIso,
      });

      return Response.json({
        sweepKey: 'recency_decay:v1',
        mode: 'incremental' as const,
        incrementalFinished: false,
        tenantId: auth.tenantId,
        userId,
        chunkExaminedCount: chunk.examinedCount,
        chunkUpdatedCount: chunk.updatedCount,
        cumulativeExamined,
        cumulativeUpdated,
        cursor: { offset: nextOffset, universeSize: universe.length },
        cappedToMaxNodes: maxNodes,
        asOfMs,
      });
    }

    await clearSweepProgress(redis, auth.tenantId, userId);

    await enqueueRecencySweepCompleted({
      eventType: 'mem.sweep.recency_decay.completed',
      tenantId: auth.tenantId,
      userId,
      examinedCount: cumulativeExamined,
      updatedCount: cumulativeUpdated,
      asOfMs,
    });

    await saveLastSweepRun(redis, {
      sweepKey: 'recency_decay:v1',
      tenantId: auth.tenantId,
      userId,
      examinedCount: cumulativeExamined,
      updatedCount: cumulativeUpdated,
      asOfMs,
      cappedToMaxNodes: maxNodes,
      completedAtIso: asOfIso,
    });

    return Response.json({
      sweepKey: 'recency_decay:v1',
      mode: 'incremental' as const,
      incrementalFinished: true,
      tenantId: auth.tenantId,
      userId,
      chunkExaminedCount: chunk.examinedCount,
      chunkUpdatedCount: chunk.updatedCount,
      examinedCount: cumulativeExamined,
      updatedCount: cumulativeUpdated,
      asOfMs,
      cappedToMaxNodes: maxNodes,
      completedAtIso: asOfIso,
    });
  }

  await clearSweepProgress(redis, auth.tenantId, userId);

  const { examinedCount, updatedCount } = await applyRecencyDecayToNodeIds({
    repo,
    tenantId: auth.tenantId,
    nodeIds: universe,
    batchSize,
    asOfMs,
    cfg,
  });

  await enqueueRecencySweepCompleted({
    eventType: 'mem.sweep.recency_decay.completed',
    tenantId: auth.tenantId,
    userId,
    examinedCount,
    updatedCount,
    asOfMs,
  });

  await saveLastSweepRun(redis, {
    sweepKey: 'recency_decay:v1',
    tenantId: auth.tenantId,
    userId,
    examinedCount,
    updatedCount,
    asOfMs,
    cappedToMaxNodes: maxNodes,
    completedAtIso: asOfIso,
  });

  return Response.json({
    sweepKey: 'recency_decay:v1',
    mode: 'full' as const,
    tenantId: auth.tenantId,
    userId,
    examinedCount,
    updatedCount,
    asOfMs,
    cappedToMaxNodes: maxNodes,
  });
}
