import type { Prisma, PrismaClient } from '../generated/client';

const MAX_QUERY_CHARS = 4000;

/** Opt-in structured slow-query logging (AS-PERF-2-5 / G3). */
export function isSlowQueryLoggingEnabled(): boolean {
  return process.env.PRISMA_LOG_SLOW_QUERIES === 'true';
}

/** Duration (ms) at or above which a query is logged as `prisma.slow_query`. Default 250. */
export function getSlowQueryThresholdMs(): number {
  const raw = process.env.PRISMA_SLOW_QUERY_MS;
  if (raw == null || raw === '') {
    return 250;
  }
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 250;
}

/**
 * 0–1 fraction of queries *below* the slow threshold to log at debug (`prisma.query_sample`).
 * Default 0 (off). Use a small value (e.g. 0.001) to spot hot paths without full query logging.
 */
export function getQueryLogSampleRate(): number {
  const raw = process.env.PRISMA_QUERY_LOG_SAMPLE_RATE;
  if (raw == null || raw === '') {
    return 0;
  }
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) {
    return 0;
  }
  return Math.min(1, n);
}

export function buildPrismaLogOptions(): Prisma.LogLevel[] | Prisma.LogDefinition[] {
  const log: Prisma.LogDefinition[] = [
    { emit: 'stdout', level: 'error' },
    { emit: 'stdout', level: 'warn' },
  ];
  if (isSlowQueryLoggingEnabled()) {
    log.push({ emit: 'event', level: 'query' });
  }
  return log;
}

/**
 * Emit one JSON line per slow (or sampled) query for log aggregation. Does not log `params` values (PII).
 */
export function registerSlowQueryListener(client: PrismaClient): void {
  if (!isSlowQueryLoggingEnabled()) {
    return;
  }

  const thresholdMs = getSlowQueryThresholdMs();
  const sampleRate = getQueryLogSampleRate();
  type QueryEventClient = PrismaClient<{
    log: [{ emit: 'event'; level: 'query' }];
  }>;

  (client as QueryEventClient).$on('query', (e: Prisma.QueryEvent) => {
    const slow = e.duration >= thresholdMs;
    const sampled = !slow && sampleRate > 0 && Math.random() < sampleRate;
    if (!slow && !sampled) {
      return;
    }

    const query =
      e.query.length > MAX_QUERY_CHARS
        ? `${e.query.slice(0, MAX_QUERY_CHARS)}…`
        : e.query;

    const payload = {
      level: slow ? 'warn' : 'debug',
      msg: slow ? 'prisma.slow_query' : 'prisma.query_sample',
      feature: 'AS-PERF-2-5-G3',
      durationMs: Math.round(e.duration * 100) / 100,
      thresholdMs: slow ? thresholdMs : undefined,
      target: e.target,
      query,
      paramsLength: typeof e.params === 'string' ? e.params.length : 0,
    };

    if (slow) {
      console.warn(JSON.stringify(payload));
    } else {
      console.debug(JSON.stringify(payload));
    }
  });
}
