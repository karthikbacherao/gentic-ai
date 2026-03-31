import { createLogger } from '@/lib/utils/logger';
import fs from 'fs';

const perfLogger = createLogger('perf-instrumentation');

export function isPerfInstrumentationEnabled(): boolean {
  return (
    process.env.ASKABLE_PERF_INSTRUMENTATION === '1' ||
    process.env.ASKABLE_PERF_INSTRUMENTATION === 'true'
  );
}

export function logPerfEvent(
  event: string,
  fields: Record<string, unknown>
): void {
  if (!isPerfInstrumentationEnabled()) return;
  perfLogger.info(`PERF ${event}`, fields);
}

export type PerfMeasurePhase = 'start' | 'end';

const inFlight = new Map<string, number>();
const eventFilePath = process.env.ASKABLE_PERF_EVENT_FILE;

function toKeyPart(v: unknown): string {
  return typeof v === 'string' && v.trim() ? v.trim() : '';
}

function measureKey(
  event: string,
  fields?: Record<string, unknown>
): string {
  const sessionId = toKeyPart(fields?.sessionId);
  const siteId = toKeyPart(fields?.siteId);
  const tenantId = toKeyPart(fields?.tenantId);
  const userId = toKeyPart(fields?.userId);
  if (!sessionId && !siteId && !tenantId && !userId) {
    return event;
  }
  return `${event}::${sessionId}::${siteId}::${tenantId}::${userId}`;
}

function appendPerfEventFile(payload: Record<string, unknown>): void {
  if (!eventFilePath) return;
  try {
    fs.appendFileSync(eventFilePath, `${JSON.stringify(payload)}\n`, 'utf8');
  } catch {
    // Best-effort sink only; logging must not break runtime paths.
  }
}

export const PERF = {
  measure(
    event: string,
    phase: PerfMeasurePhase,
    fields?: Record<string, unknown>
  ): void {
    if (!isPerfInstrumentationEnabled()) return;
    const now = Date.now();
    const key = measureKey(event, fields);
    if (phase === 'start') {
      inFlight.set(key, now);
      const payload = {
        ts: now,
        event,
        phase,
        fields: fields ?? {},
      };
      appendPerfEventFile(payload);
      logPerfEvent(event, { phase, ...(fields ?? {}) });
      return;
    }
    const start = inFlight.get(key);
    const valueMs = start != null ? now - start : undefined;
    if (start != null) inFlight.delete(key);
    const payload = {
      ts: now,
      event,
      phase,
      valueMs,
      fields: fields ?? {},
    };
    appendPerfEventFile(payload);
    logPerfEvent(event, { phase, valueMs, ...(fields ?? {}) });
  },
};
