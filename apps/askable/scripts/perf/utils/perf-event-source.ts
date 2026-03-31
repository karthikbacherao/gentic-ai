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

export function collectMetricSamples(
  events: PerfEventRecord[],
  sessionIds: string[],
  eventName: string
): number[] {
  if (sessionIds.length === 0) return [];
  const ids = new Set(sessionIds);
  const out: number[] = [];
  for (const e of events) {
    if (e.phase !== 'end') continue;
    if (e.event !== eventName) continue;
    const sid = String((e.fields?.sessionId as string | undefined) ?? '');
    if (!ids.has(sid)) continue;
    if (typeof e.valueMs === 'number' && Number.isFinite(e.valueMs)) {
      out.push(e.valueMs);
    }
  }
  return out;
}
