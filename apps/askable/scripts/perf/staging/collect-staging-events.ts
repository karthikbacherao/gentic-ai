import fs from 'fs/promises';
import path from 'path';
import { distribution } from '../utils/stats';
import type { MetricDistribution } from '../types';
import { config as dotenvConfig } from 'dotenv';

interface Args {
  baseUrl: string;
  wsBaseUrl?: string;
  runDir: string;
  adminToken: string;
}

interface SessionTurn {
  turnIndex: number;
  firstResponseMs: number | null;
  turnEndToEndMs: number | null;
  success: boolean;
  error?: string;
}

interface SessionRecord {
  sessionId: string;
  sessionInitMs?: number;
  wsConnectMs?: number;
  introFirstResponseMs?: number | null;
  turns: SessionTurn[];
}

interface PerfEventRecord {
  ts?: number;
  event?: string;
  phase?: string;
  valueMs?: number;
  fields?: Record<string, unknown>;
}

function loadAskableEnv(): void {
  const nodeEnv = process.env.NODE_ENV || 'development';
  dotenvConfig({ path: '.env', quiet: true });
  dotenvConfig({ path: '.env.local', quiet: true });
  dotenvConfig({ path: `.env.${nodeEnv}`, quiet: true });
  dotenvConfig({ path: `.env.${nodeEnv}.local`, quiet: true });
}

function parseArgs(argv: string[]): Args {
  const map = new Map<string, string>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const val = argv[i + 1];
    if (val && !val.startsWith('--')) {
      map.set(key, val);
      i++;
    } else {
      map.set(key, 'true');
    }
  }
  const baseUrl = map.get('base-url') ?? '';
  const wsBaseUrl = map.get('ws-base-url');
  const runDir = map.get('run-dir') ?? '';
  const adminToken = map.get('admin-token') ?? process.env.PERF_ADMIN_TOKEN ?? '';
  if (!baseUrl) {
    throw new Error('Missing --base-url');
  }
  if (!runDir) {
    throw new Error('Missing --run-dir');
  }
  if (!adminToken) {
    throw new Error('Missing --admin-token (or PERF_ADMIN_TOKEN)');
  }
  return { baseUrl, wsBaseUrl, runDir, adminToken };
}

async function loadSessions(runDir: string): Promise<SessionRecord[]> {
  const p = path.resolve(runDir, 'sessions.json');
  const raw = await fs.readFile(p, 'utf8');
  const parsed = JSON.parse(raw) as Array<{
    sessionId: string;
    turns: SessionTurn[];
  }>;
  return parsed.map((s) => ({
    sessionId: s.sessionId,
    sessionInitMs: (s as { sessionInitMs?: number }).sessionInitMs,
    wsConnectMs: (s as { wsConnectMs?: number }).wsConnectMs,
    introFirstResponseMs: (s as { introFirstResponseMs?: number | null }).introFirstResponseMs,
    turns: s.turns ?? [],
  }));
}

async function fetchEvents(baseUrl: string, adminToken: string): Promise<PerfEventRecord[]> {
  const resp = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/perf/events`, {
    method: 'GET',
    headers: {
      'x-perf-admin-token': adminToken,
    },
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`GET /api/perf/events failed: ${resp.status} ${text.slice(0, 300)}`);
  }
  const text = await resp.text();
  const events: PerfEventRecord[] = [];
  for (const line of text.split('\n')) {
    const s = line.trim();
    if (!s) continue;
    try {
      events.push(JSON.parse(s) as PerfEventRecord);
    } catch {
      // ignore malformed
    }
  }
  return events;
}

async function fetchEventsMerged(
  baseUrl: string,
  wsBaseUrl: string | undefined,
  adminToken: string
): Promise<PerfEventRecord[]> {
  const appEvents = await fetchEvents(baseUrl, adminToken);
  if (!wsBaseUrl || !wsBaseUrl.trim()) return appEvents;
  const wsEvents = await fetchEvents(wsBaseUrl, adminToken);
  return [...appEvents, ...wsEvents];
}

function countEndEventsForSessions(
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

function collectMetric(
  events: PerfEventRecord[],
  sessionIds: string[],
  eventName: string,
  predicate?: (e: PerfEventRecord) => boolean
): number[] {
  if (sessionIds.length === 0) return [];
  const ids = new Set(sessionIds);
  const out: number[] = [];
  for (const e of events) {
    if (e.phase !== 'end') continue;
    if (e.event !== eventName) continue;
    const sid = String((e.fields?.sessionId as string | undefined) ?? '');
    if (!ids.has(sid)) continue;
    if (predicate && !predicate(e)) continue;
    if (typeof e.valueMs === 'number' && Number.isFinite(e.valueMs)) {
      out.push(e.valueMs);
    }
  }
  return out;
}

function collectMetricAny(
  events: PerfEventRecord[],
  sessionIds: string[],
  eventNames: string[]
): number[] {
  const out: number[] = [];
  for (const name of eventNames) {
    out.push(...collectMetric(events, sessionIds, name));
  }
  return out;
}

interface LayerMetricRow {
  metric: string;
  p50: number;
  p95: number;
  p99: number;
  mean: number;
  count: number;
}

function toRow(metric: string, dist: MetricDistribution): LayerMetricRow {
  return {
    metric,
    p50: dist.p50,
    p95: dist.p95,
    p99: dist.p99,
    mean: dist.mean,
    count: dist.count,
  };
}

async function writeLayerMetrics(
  runDir: string,
  rows: LayerMetricRow[]
): Promise<void> {
  const outJson = {
    generatedAt: new Date().toISOString(),
    metrics: rows,
  };
  await fs.writeFile(
    path.resolve(runDir, 'layer-metrics.json'),
    JSON.stringify(outJson, null, 2),
    'utf8'
  );

  const header = 'metric,p50,p95,p99,mean,count';
  const csvLines = [header];
  for (const r of rows) {
    csvLines.push(
      `${r.metric},${r.p50},${r.p95},${r.p99},${r.mean},${r.count}`
    );
  }
  await fs.writeFile(
    path.resolve(runDir, 'layer-metrics.csv'),
    csvLines.join('\n'),
    'utf8'
  );
}

async function main(): Promise<void> {
  loadAskableEnv();
  const args = parseArgs(process.argv.slice(2));
  process.stdout.write(
    `[staging-collect] using runDir=${args.runDir} baseUrl=${args.baseUrl}${args.wsBaseUrl ? ` wsBaseUrl=${args.wsBaseUrl}` : ''}\n`
  );
  const sessions = await loadSessions(args.runDir);
  const sessionIds = sessions.map((s) => s.sessionId);
  if (sessionIds.length === 0) {
    throw new Error('No sessions found in sessions.json');
  }

  const events = await fetchEventsMerged(args.baseUrl, args.wsBaseUrl, args.adminToken);
  process.stdout.write(
    `[staging-collect] fetched ${events.length} events from /api/perf/events\n`
  );

  process.stdout.write(
    `[staging-collect] fetched events: ${JSON.stringify(events, null, 2)} \n`
  );

  const upstreamConnectN = countEndEventsForSessions(
    events,
    sessionIds,
    'gemini.upstream.model.connect.ms'
  );
  const upstreamResponseN = countEndEventsForSessions(
    events,
    sessionIds,
    'website.upstream.model.first_response.ms'
  );
  const turnResponseN = countEndEventsForSessions(
    events,
    sessionIds,
    'website.turn.response.ms'
  );
  if (
    sessionIds.length > 0 &&
    upstreamConnectN === 0 &&
    upstreamResponseN === 0 &&
    turnResponseN === 0
  ) {
    process.stderr.write(
      `[staging-collect] warning: no WebSocket-layer perf events matched this run's sessionIds ` +
        `(gemini.upstream / website.upstream / website.turn all 0). ` +
        `Common cause with split deployments: collector is reading only app /api/perf/events. ` +
        `Pass --ws-base-url so events from ws-server /api/perf/events are merged. ` +
        `Also verify ASKABLE_PERF_INSTRUMENTATION=1 and ASKABLE_PERF_EVENT_FILE are set on ws-server.\n`
    );
  }

  const rows: LayerMetricRow[] = [];

  const l1FromSessions = sessions
    .map((s) =>
      typeof s.sessionInitMs === 'number' && Number.isFinite(s.sessionInitMs)
        ? s.sessionInitMs
        : null
    )
    .filter((v): v is number => typeof v === 'number');

  const l1FromEvents = collectMetricAny(events, sessionIds, [
    'voice_proxy.l1.entry_to_session_ready.ms',
    'voice_proxy.request.total',
  ]);
  const l1 = l1FromSessions.length > 0 ? l1FromSessions : l1FromEvents;
  rows.push(toRow('l1.api.entry_to_session_ready.ms', distribution(l1)));

  const apiEntryToFirstAgentAudio = sessions
    .map((s) => {
      if (typeof s.sessionInitMs !== 'number' || !Number.isFinite(s.sessionInitMs)) return null;
      if (typeof s.wsConnectMs !== 'number' || !Number.isFinite(s.wsConnectMs)) return null;
      if (
        typeof s.introFirstResponseMs !== 'number' ||
        !Number.isFinite(s.introFirstResponseMs)
      ) {
        return null;
      }
      return s.sessionInitMs + s.wsConnectMs + s.introFirstResponseMs;
    })
    .filter((v): v is number => typeof v === 'number');
  rows.push(
    toRow(
      'api.entry_to_intro_audio_on_client.ms',
      distribution(apiEntryToFirstAgentAudio)
    )
  );

  const upstreamConnect = collectMetric(
    events,
    sessionIds,
    'gemini.upstream.model.connect.ms'
  );
  rows.push(toRow('upstream.model.connect.ms', distribution(upstreamConnect)));

  const upstreamResponse = collectMetric(
    events,
    sessionIds,
    'website.upstream.model.first_response.ms'
  );
  rows.push(
    toRow('upstream.model.response.ms', distribution(upstreamResponse))
  );

  const turnResponseAll = collectMetric(
    events,
    sessionIds,
    'website.turn.response.ms'
  );
  rows.push(
    toRow(
      'conversation.response.vad_complete_to_first_audio.ms',
      distribution(turnResponseAll)
    )
  );

  const turnResponseNormal = collectMetric(
    events,
    sessionIds,
    'website.turn.response.ms',
    (e) => (e.fields?.hadToolCalls as boolean | undefined) !== true
  );
  rows.push(
    toRow('conversation.response.normal.ms', distribution(turnResponseNormal))
  );

  const turnResponseWithToolCalls = collectMetric(
    events,
    sessionIds,
    'website.turn.response.ms',
    (e) => (e.fields?.hadToolCalls as boolean | undefined) === true
  );
  rows.push(
    toRow(
      'conversation.response.with_tool_calls.ms',
      distribution(turnResponseWithToolCalls)
    )
  );

  await writeLayerMetrics(args.runDir, rows);
  process.stdout.write(
    `[staging-collect] wrote layer metrics to ${args.runDir}/layer-metrics.{json,csv}\n`
  );
}

void main().catch((e: unknown) => {
  const msg = e instanceof Error ? e.stack ?? e.message : String(e);
  process.stderr.write(`${msg}\n`);
  process.exit(1);
});

