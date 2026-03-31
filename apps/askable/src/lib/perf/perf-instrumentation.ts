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
    if (phase === 'start') {
      inFlight.set(event, now);
      appendPerfEventFile({
        ts: now,
        event,
        phase,
        fields: fields ?? {},
      });
      logPerfEvent(event, { phase, ...(fields ?? {}) });
      return;
    }
    const start = inFlight.get(event);
    const valueMs = start != null ? now - start : undefined;
    if (start != null) inFlight.delete(event);
    appendPerfEventFile({
      ts: now,
      event,
      phase,
      valueMs,
      fields: fields ?? {},
    });
    logPerfEvent(event, { phase, valueMs, ...(fields ?? {}) });
  },
};
