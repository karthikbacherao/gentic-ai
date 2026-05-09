import type Redis from 'ioredis';
import { z } from 'zod';

const SWEEP_KEY = 'recency_decay:v1';

export const sweepRunRecordSchema = z.object({
  sweepKey: z.literal(SWEEP_KEY),
  tenantId: z.string(),
  userId: z.string(),
  examinedCount: z.number().int().nonnegative(),
  updatedCount: z.number().int().nonnegative(),
  asOfMs: z.number(),
  cappedToMaxNodes: z.number().int().positive().optional(),
  completedAtIso: z.string().datetime(),
});

export type SweepRunRecord = z.infer<typeof sweepRunRecordSchema>;

const PREFIX = 'agentmem:v1';

export function redisSweepCheckpointKey(tenantId: string, userId: string): string {
  return `${PREFIX}:sweep:last:${SWEEP_KEY}:${tenantId}:${userId}`;
}

export async function saveLastSweepRun(redis: Redis, record: SweepRunRecord): Promise<void> {
  const parsed = sweepRunRecordSchema.parse(record);
  const key = redisSweepCheckpointKey(parsed.tenantId, parsed.userId);
  await redis.set(key, JSON.stringify(parsed));
}

export async function loadLastSweepRun(
  redis: Redis,
  tenantId: string,
  userId: string
): Promise<SweepRunRecord | null> {
  const raw = await redis.get(redisSweepCheckpointKey(tenantId, userId));
  if (!raw) return null;
  const json: unknown = JSON.parse(raw);
  const r = sweepRunRecordSchema.safeParse(json);
  return r.success ? r.data : null;
}

/** In-flight incremental **`recency_decay:v1`** cursor (distinct from **`loadLastSweepRun`** completed rows). */
export const sweepProgressSchema = z.object({
  sweepKey: z.literal(SWEEP_KEY),
  tenantId: z.string(),
  userId: z.string(),
  /** Next index into the sorted-universe snapshot for this run. */
  offset: z.number().int().nonnegative(),
  universeSignature: z.string().min(1),
  cappedToMaxNodes: z.number().int().positive().optional(),
  cumulativeExamined: z.number().int().nonnegative(),
  cumulativeUpdated: z.number().int().nonnegative(),
  startedAtIso: z.string().datetime(),
  updatedAtIso: z.string().datetime(),
});

export type SweepProgressRecord = z.infer<typeof sweepProgressSchema>;

export function redisSweepProgressKey(tenantId: string, userId: string): string {
  return `${PREFIX}:sweep:progress:${SWEEP_KEY}:${tenantId}:${userId}`;
}

export async function loadSweepProgress(
  redis: Redis,
  tenantId: string,
  userId: string
): Promise<SweepProgressRecord | null> {
  const raw = await redis.get(redisSweepProgressKey(tenantId, userId));
  if (!raw) return null;
  const json: unknown = JSON.parse(raw);
  const r = sweepProgressSchema.safeParse(json);
  return r.success ? r.data : null;
}

export async function saveSweepProgress(redis: Redis, record: SweepProgressRecord): Promise<void> {
  const parsed = sweepProgressSchema.parse(record);
  await redis.set(redisSweepProgressKey(parsed.tenantId, parsed.userId), JSON.stringify(parsed));
}

export async function clearSweepProgress(redis: Redis, tenantId: string, userId: string): Promise<void> {
  await redis.del(redisSweepProgressKey(tenantId, userId));
}

export function sweepUniverseSignature(sortedIds: readonly string[]): string {
  const n = sortedIds.length;
  if (n === 0) return '0';
  const first = sortedIds[0]!;
  const last = sortedIds[n - 1]!;
  return `${n}:${first}:${last}`;
}
