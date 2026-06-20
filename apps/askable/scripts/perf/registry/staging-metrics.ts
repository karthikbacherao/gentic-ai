/**
 * Single registry for staging load summary + collect layer metrics.
 * Add new counters here so load, collect, and regression outputs stay aligned.
 */

import { distribution } from '../utils/stats';
import type { MetricDistribution } from '../types';
import {
  collectEndPhaseSamples,
  countEndEventsForSessions,
  type PerfEventRecord,
} from '../utils/perf-event-source';

// --- Layer metrics (collect-staging-events / layer-metrics.json) ---

export interface StagingSessionRecord {
  sessionId: string;
  sessionInitMs?: number;
  wsConnectMs?: number;
  introFirstResponseMs?: number | null;
  turns: Array<{
    turnIndex: number;
    firstResponseMs?: number | null;
    turnEndToEndMs?: number | null;
  }>;
}

export interface StagingLayerContext {
  events: PerfEventRecord[];
  sessionIds: string[];
  sessions: StagingSessionRecord[];
}

export interface StagingLayerMetricRow {
  metric: string;
  p50: number;
  p95: number;
  p99: number;
  mean: number;
  count: number;
}

function toRow(metric: string, dist: MetricDistribution): StagingLayerMetricRow {
  return {
    metric,
    p50: dist.p50,
    p95: dist.p95,
    p99: dist.p99,
    mean: dist.mean,
    count: dist.count,
  };
}

type LayerSamplesFn = (ctx: StagingLayerContext) => number[];

/**
 * Ordered list: each entry defines one row in layer-metrics.{json,csv}.
 * Add a new object here when introducing a server- or hybrid-derived staging metric.
 */
const STAGING_LAYER_METRIC_SAMPLES: Array<{ id: string; samples: LayerSamplesFn }> = [
  {
    id: 'l1.api.entry_to_session_ready.ms',
    samples: (ctx) => {
      const l1FromSessions = ctx.sessions
        .map((s) =>
          typeof s.sessionInitMs === 'number' && Number.isFinite(s.sessionInitMs)
            ? s.sessionInitMs
            : null
        )
        .filter((v): v is number => typeof v === 'number');
      const l1FromEvents = collectEndPhaseSamples(ctx.events, ctx.sessionIds, {
        eventNames: [
          'voice_proxy.l1.entry_to_session_ready.ms',
          'voice_proxy.request.total',
        ],
      });
      return l1FromSessions.length > 0 ? l1FromSessions : l1FromEvents;
    },
  },
  {
    id: 'api.entry_to_intro_audio_on_client.ms',
    samples: (ctx) =>
      ctx.sessions
        .map((s) => {
          if (typeof s.sessionInitMs !== 'number' || !Number.isFinite(s.sessionInitMs)) {
            return null;
          }
          if (typeof s.wsConnectMs !== 'number' || !Number.isFinite(s.wsConnectMs)) {
            return null;
          }
          if (
            typeof s.introFirstResponseMs !== 'number' ||
            !Number.isFinite(s.introFirstResponseMs)
          ) {
            return null;
          }
          return s.sessionInitMs + s.wsConnectMs + s.introFirstResponseMs;
        })
        .filter((v): v is number => typeof v === 'number'),
  },
  {
    id: 'native-audio.tool.round_trip.ms',
    samples: (ctx) =>
      collectEndPhaseSamples(ctx.events, ctx.sessionIds, {
        eventNames: ['native-audio.tool.round_trip.ms'],
      }),
  },
  {
    id: 'upstream.model.connect.ms',
    samples: (ctx) =>
      collectEndPhaseSamples(ctx.events, ctx.sessionIds, {
        eventNames: ['gemini.upstream.model.connect.ms'],
      }),
  },
  {
    id: 'upstream.model.response.ms',
    samples: (ctx) =>
      collectEndPhaseSamples(ctx.events, ctx.sessionIds, {
        eventNames: ['website.upstream.model.first_response.ms'],
      }),
  },
  {
    id: 'conversation.response.vad_complete_to_first_audio.ms',
    samples: (ctx) =>
      collectEndPhaseSamples(ctx.events, ctx.sessionIds, {
        eventNames: ['website.turn.response.ms'],
      }),
  },
  {
    id: 'conversation.response.normal.ms',
    samples: (ctx) =>
      collectEndPhaseSamples(ctx.events, ctx.sessionIds, {
        eventNames: ['website.turn.response.ms'],
        predicate: (e) => (e.fields?.hadToolCalls as boolean | undefined) !== true,
      }),
  },
  {
    id: 'conversation.response.with_tool_calls.ms',
    samples: (ctx) =>
      collectEndPhaseSamples(ctx.events, ctx.sessionIds, {
        eventNames: ['website.turn.response.ms'],
        predicate: (e) => (e.fields?.hadToolCalls as boolean | undefined) === true,
      }),
  },
];

export function buildStagingLayerMetricRows(
  ctx: StagingLayerContext
): StagingLayerMetricRow[] {
  return STAGING_LAYER_METRIC_SAMPLES.map((def) =>
    toRow(def.id, distribution(def.samples(ctx)))
  );
}

/** Event names used to detect missing WS-layer instrumentation for this run. */
export const STAGING_WS_LAYER_EMPTY_WARN_EVENTS = [
  'gemini.upstream.model.connect.ms',
  'native-audio.tool.round_trip.ms',
  'website.upstream.model.first_response.ms',
  'website.turn.response.ms',
] as const;

export function shouldWarnStagingNoWsLayerEvents(ctx: StagingLayerContext): boolean {
  if (ctx.sessionIds.length === 0) return false;
  return STAGING_WS_LAYER_EMPTY_WARN_EVENTS.every(
    (name) => countEndEventsForSessions(ctx.events, ctx.sessionIds, name) === 0
  );
}

// --- Staging load summary (summary.md from staging-load-run) ---

export interface StagingLoadSessionLike {
  sessionInitMs: number;
  wsConnectMs: number;
  turns: Array<{
    firstResponseMs: number | null;
    turnEndToEndMs: number | null;
  }>;
}

type LoadSummarySamplesFn = (sessions: StagingLoadSessionLike[]) => number[];

const STAGING_LOAD_SUMMARY_METRICS: Array<{ id: string; samples: LoadSummarySamplesFn }> = [
  {
    id: 'session.init.ms',
    samples: (sessions) =>
      sessions.map((s) => s.sessionInitMs).filter((v) => v > 0),
  },
  {
    id: 'ws.connect.ms',
    samples: (sessions) =>
      sessions.map((s) => s.wsConnectMs).filter((v) => v > 0),
  },
  {
    id: 'turn.first_response.ms',
    samples: (sessions) => {
      const out: number[] = [];
      for (const s of sessions) {
        for (const t of s.turns) {
          if (typeof t.firstResponseMs === 'number' && Number.isFinite(t.firstResponseMs)) {
            out.push(t.firstResponseMs);
          }
        }
      }
      return out;
    },
  },
  {
    id: 'turn.end_to_end.ms',
    samples: (sessions) => {
      const out: number[] = [];
      for (const s of sessions) {
        for (const t of s.turns) {
          if (typeof t.turnEndToEndMs === 'number' && Number.isFinite(t.turnEndToEndMs)) {
            out.push(t.turnEndToEndMs);
          }
        }
      }
      return out;
    },
  },
];

export function buildStagingLoadSummaryMarkdownTable(
  runId: string,
  headerLines: string[],
  sessions: StagingLoadSessionLike[]
): string {
  const lines = [
    `# Staging load run ${runId}`,
    '',
    ...headerLines,
    '',
    '## Metrics',
    '',
    '| Metric | p50 | p95 | p99 | mean | count |',
    '|--------|-----|-----|-----|------|-------|',
  ];
  for (const def of STAGING_LOAD_SUMMARY_METRICS) {
    const dist = distribution(def.samples(sessions));
    lines.push(
      `| ${def.id} | ${dist.p50.toFixed(1)} | ${dist.p95.toFixed(1)} | ${dist.p99.toFixed(1)} | ${dist.mean.toFixed(1)} | ${dist.count} |`
    );
  }
  lines.push('');
  return lines.join('\n');
}
