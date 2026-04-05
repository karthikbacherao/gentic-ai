import fs from 'fs/promises';

export interface PerfEventRecord {
  ts?: number;
  event?: string;
  phase?: string;
  valueMs?: number;
  fields?: Record<string, unknown>;
}

export async function readPerfEvents(): Promise<PerfEventRecord[]> {
  const p = process.env.ASKABLE_PERF_EVENT_FILE;
  if (!p) return [];
  let raw = '';
  try {
    raw = await fs.readFile(p, 'utf8');
  } catch {
    return [];
  }
  const out: PerfEventRecord[] = [];
  for (const line of raw.split('\n')) {
    const s = line.trim();
    if (!s) continue;
    try {
      const obj = JSON.parse(s) as PerfEventRecord;
      out.push(obj);
    } catch {
      // ignore malformed line
    }
  }
  return out;
}

/** Count valid end-phase samples for an event name and session id set. */
export function countEndEventsForSessions(
  events: PerfEventRecord[],
  sessionIds: string[],
  eventName: string
): number {
  const ids = new Set(sessionIds);
  let n = 0;
  for (const e of events) {
    if (e.phase !== 'end') continue;
    if (e.event !== eventName) continue;
    const sid = String((e.fields?.sessionId as string | undefined) ?? '');
    if (!ids.has(sid)) continue;
    if (typeof e.valueMs === 'number' && Number.isFinite(e.valueMs)) n++;
  }
  return n;
}

/**
 * Collect `valueMs` from end-phase events matching any of `eventNames`,
 * optionally filtered by `predicate`. Session must be in `sessionIds`.
 */
export function collectEndPhaseSamples(
  events: PerfEventRecord[],
  sessionIds: string[],
  opts: { eventNames: string[]; predicate?: (e: PerfEventRecord) => boolean }
): number[] {
  if (sessionIds.length === 0 || opts.eventNames.length === 0) return [];
  const ids = new Set(sessionIds);
  const nameSet = new Set(opts.eventNames);
  const out: number[] = [];
  for (const e of events) {
    if (e.phase !== 'end') continue;
    if (!e.event || !nameSet.has(e.event)) continue;
    const sid = String((e.fields?.sessionId as string | undefined) ?? '');
    if (!ids.has(sid)) continue;
    if (opts.predicate && !opts.predicate(e)) continue;
    if (typeof e.valueMs === 'number' && Number.isFinite(e.valueMs)) {
      out.push(e.valueMs);
    }
  }
  return out;
}

export function collectMetricSamples(
  events: PerfEventRecord[],
  sessionIds: string[],
  eventName: string
): number[] {
  return collectEndPhaseSamples(events, sessionIds, { eventNames: [eventName] });
}
