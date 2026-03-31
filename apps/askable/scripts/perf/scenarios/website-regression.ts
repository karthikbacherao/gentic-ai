/**
 * Website regression suite using real Askable widget transport:
 * /api/voice/proxy -> wsUrl -> WebSocket connect.
 */

import { buildSegments } from '../core/segments';
import { layerMetric } from '../core/layer-metrics';
import type { ScenarioResult } from '../types';
import {
  getFetchTimeoutMs,
  getPerfBaseUrl,
  getPerfOrigin,
  getPerfSiteId,
  getSampleCount,
  shouldSkipHttpProbes,
} from '../config/perf-env';
import { perfErrLine } from '../utils/perf-log';
import { collectMetricSamples, readPerfEvents } from '../utils/perf-event-source';
import { measureHttpTurn } from '../utils/http-turn';
import { measureWsConnectMs } from '../utils/ws-connect';
import { turnsFromLatencySamples } from './sample-helpers';
import type { TurnRecord } from '../types';

async function createWebsiteVoiceSession(
  sampleIndex: number
): Promise<{
  http: { status: number; ttfbMs: number; e2eMs: number };
  wsUrl: string;
  sessionId: string;
}> {
  const base = getPerfBaseUrl();
  const origin = getPerfOrigin();
  const siteId = getPerfSiteId();
  const timeoutMs = getFetchTimeoutMs();
  const timing = await measureHttpTurn(
    `${base}/api/voice/proxy`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: origin,
      },
      body: JSON.stringify({
        siteId,
        fingerprint: `perf-fp-${Date.now()}-${sampleIndex}`,
        language: 'en',
      }),
    },
    timeoutMs
  );
  if (timing.status >= 400) {
    throw new Error(`/api/voice/proxy HTTP ${timing.status}`);
  }
  const parsed = JSON.parse(timing.bodyText || '{}') as {
    wsUrl?: string;
    sessionId?: string;
  };
  if (!parsed.wsUrl || !parsed.sessionId) {
    throw new Error('/api/voice/proxy missing wsUrl/sessionId in response');
  }
  return {
    http: {
      status: timing.status,
      ttfbMs: timing.responseFirstByteMs,
      e2eMs: timing.turnEndToEndMs,
    },
    wsUrl: parsed.wsUrl,
    sessionId: parsed.sessionId,
  };
}

async function runWebConn02WsConnect(): Promise<ScenarioResult> {
  const n = getSampleCount();
  const wsSamples: number[] = [];
  const sessionSetupSamples: number[] = [];
  const sessionIds: string[] = [];
  for (let i = 0; i < n; i++) {
    try {
      const session = await createWebsiteVoiceSession(i);
      sessionIds.push(session.sessionId);
      perfErrLine(
        `[perf] web-conn-02-ws-connect: sample ${i + 1}/${n} -> ${session.wsUrl}`
      );
      const wsMs = await measureWsConnectMs(session.wsUrl);
      wsSamples.push(wsMs);
      sessionSetupSamples.push(session.http.e2eMs + wsMs);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return {
        scenarioId: 'web-conn-02-ws-connect',
        agentVariant: 'website',
        success: false,
        errorMessage: msg,
        turns: [],
        segments: buildSegments([]),
      };
    }
  }

  const turns = turnsFromLatencySamples(wsSamples);
  const events = await readPerfEvents();
  const modelConnectSamples = collectMetricSamples(
    events,
    sessionIds,
    'gemini.upstream.model.connect.ms'
  );
  return {
    scenarioId: 'web-conn-02-ws-connect',
    agentVariant: 'website',
    success: true,
    turns,
    segments: buildSegments(turns),
    layerMetrics: [
      layerMetric('web.ws.connect.ms', wsSamples),
      layerMetric('session.connection.setup.ms', sessionSetupSamples),
      layerMetric('upstream.model.connect.ms', modelConnectSamples),
    ],
    connectionSampleMs:
      wsSamples.reduce((a, b) => a + b, 0) / wsSamples.length,
  };
}

async function runWebConn01(): Promise<ScenarioResult> {
  if (shouldSkipHttpProbes()) {
    return {
      scenarioId: 'web-conn-01-voice-proxy-session-init',
      agentVariant: 'website',
      success: true,
      errorMessage:
        'SKIPPED: ASKABLE_PERF_SKIP_HTTP=1 (no HTTP probe).',
      turns: [],
      segments: buildSegments([]),
    };
  }
  try {
    const n = getSampleCount();
    const ttfbSamples: number[] = [];
    const e2eSamples: number[] = [];
    const sessionIds: string[] = [];
    for (let i = 0; i < n; i++) {
      perfErrLine(
        `[perf] web-conn-01-voice-proxy-session-init: sample ${i + 1}/${n} -> ${getPerfBaseUrl()}/api/voice/proxy`
      );
      const session = await createWebsiteVoiceSession(i);
      sessionIds.push(session.sessionId);
      ttfbSamples.push(session.http.ttfbMs);
      e2eSamples.push(session.http.e2eMs);
    }
    const events = await readPerfEvents();
    const modelConnectSamples = collectMetricSamples(
      events,
      sessionIds,
      'gemini.upstream.model.connect.ms'
    );
    const turns = turnsFromLatencySamples(e2eSamples);
    return {
      scenarioId: 'web-conn-01-voice-proxy-session-init',
      agentVariant: 'website',
      success: true,
      turns,
      segments: buildSegments(turns),
      layerMetrics: [
        layerMetric('web.widget.session_init.ms', e2eSamples),
        layerMetric('l1.api.entry_to_session_ready.ms', ttfbSamples),
        layerMetric('upstream.model.connect.ms', modelConnectSamples),
      ],
      connectionSampleMs:
        e2eSamples.reduce((a, b) => a + b, 0) / e2eSamples.length,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      scenarioId: 'web-conn-01-voice-proxy-session-init',
      agentVariant: 'website',
      success: false,
      errorMessage: msg,
      turns: [],
      segments: buildSegments([]),
    };
  }
}

function skippedWebsiteScenario(
  scenarioId: string,
  reason: string
): ScenarioResult {
  return {
    scenarioId,
    agentVariant: 'website',
    success: true,
    errorMessage: `SKIPPED: ${reason}`,
    turns: [],
    segments: buildSegments([]),
  };
}

async function runWebsiteConversationScenario(
  scenarioId: string,
  cycles: number
): Promise<ScenarioResult> {
  if (shouldSkipHttpProbes()) {
    return skippedWebsiteScenario(
      scenarioId,
      'ASKABLE_PERF_SKIP_HTTP=1 (voice session probes disabled).'
    );
  }

  const turns: TurnRecord[] = [];
  const ttfbSamples: number[] = [];
  const e2eSamples: number[] = [];
  const wsSamples: number[] = [];
  const setupSamples: number[] = [];
  const sessionIds: string[] = [];
  try {
    for (let i = 0; i < cycles; i++) {
      perfErrLine(`[perf] ${scenarioId}: cycle ${i + 1}/${cycles} -> /api/voice/proxy + ws connect`);
      const session = await createWebsiteVoiceSession(i);
      sessionIds.push(session.sessionId);
      const wsConnectMs = await measureWsConnectMs(session.wsUrl);
      perfErrLine(
        `[perf] ${scenarioId}: ws connected in ${wsConnectMs}ms`
      );

      ttfbSamples.push(session.http.ttfbMs);
      e2eSamples.push(session.http.e2eMs);
      wsSamples.push(wsConnectMs);
      setupSamples.push(session.http.e2eMs + wsConnectMs);
      turns.push({
        turnIndex: i,
        turnType: 'normal',
        toolCallCount: 0,
        toolChainDepth: 0,
        responseFirstByteMs: session.http.ttfbMs,
        turnEndToEndMs: session.http.e2eMs + wsConnectMs,
      });
    }

    const events = await readPerfEvents();
    const modelConnectSamples = collectMetricSamples(
      events,
      sessionIds,
      'gemini.upstream.model.connect.ms'
    );
    const firstResponseSamples = collectMetricSamples(
      events,
      sessionIds,
      'website.upstream.model.first_response.ms'
    );
    return {
      scenarioId,
      agentVariant: 'website',
      success: true,
      turns,
      segments: buildSegments(turns),
      layerMetrics: [
        layerMetric('l1.api.entry_to_session_ready.ms', ttfbSamples),
        layerMetric('web.widget.session_init.ms', e2eSamples),
        layerMetric('web.ws.connect.ms', wsSamples),
        layerMetric('session.connection.setup.ms', setupSamples),
        layerMetric('upstream.model.connect.ms', modelConnectSamples),
        layerMetric('upstream.model.first_response.ms', firstResponseSamples),
      ],
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const events = await readPerfEvents();
    const modelConnectSamples = collectMetricSamples(
      events,
      sessionIds,
      'gemini.upstream.model.connect.ms'
    );
    const firstResponseSamples = collectMetricSamples(
      events,
      sessionIds,
      'website.upstream.model.first_response.ms'
    );
    return {
      scenarioId,
      agentVariant: 'website',
      success: false,
      errorMessage: msg,
      turns,
      segments: buildSegments(turns),
      layerMetrics: [
        layerMetric('l1.api.entry_to_session_ready.ms', ttfbSamples),
        layerMetric('web.widget.session_init.ms', e2eSamples),
        layerMetric('web.ws.connect.ms', wsSamples),
        layerMetric('session.connection.setup.ms', setupSamples),
        layerMetric('upstream.model.connect.ms', modelConnectSamples),
        layerMetric('upstream.model.first_response.ms', firstResponseSamples),
      ],
    };
  }
}

/**
 * Full website regression suite per design doc (connection + conversation stubs).
 */
export async function runWebsiteRegressionSuite(): Promise<ScenarioResult[]> {
  perfErrLine('[perf] website-regression-suite: starting connection probes…');
  const conn = await runWebConn01();
  perfErrLine('[perf] website-regression-suite: WS scenario…');
  const ws = await runWebConn02WsConnect();
  perfErrLine('[perf] website-regression-suite: live conversation scenarios…');

  return [
    conn,
    ws,
    await runWebsiteConversationScenario('web-conv-01-first-response-ttfb', 3),
    await runWebsiteConversationScenario('web-conv-02-turn-e2e-latency', 4),
    await runWebsiteConversationScenario('web-conv-03-tool-heavy-turns', 5),
  ];
}
