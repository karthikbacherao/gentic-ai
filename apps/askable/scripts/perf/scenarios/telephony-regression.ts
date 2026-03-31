/**
 * Telephony regression suite using real Exotel transport:
 * /api/exotel/get-vapi-url -> url -> WebSocket connect.
 */

import { buildSegments } from '../core/segments';
import { layerMetric } from '../core/layer-metrics';
import type { ScenarioResult } from '../types';
import {
  getExotelProbeParams,
  getFetchTimeoutMs,
  getPerfBaseUrl,
  getSampleCount,
  shouldSkipHttpProbes,
} from '../config/perf-env';
import { perfErrLine } from '../utils/perf-log';
import { collectMetricSamples, readPerfEvents } from '../utils/perf-event-source';
import { measureHttpTurn } from '../utils/http-turn';
import { measureWsConnectMs } from '../utils/ws-connect';
import { turnsFromLatencySamples } from './sample-helpers';
import type { TurnRecord } from '../types';

async function requestExotelWsUrl(
  sampleIndex: number
): Promise<{
  http: { status: number; ttfbMs: number; e2eMs: number };
  wsUrl: string;
  sessionId?: string;
}> {
  const base = getPerfBaseUrl();
  const { from, to, siteId } = getExotelProbeParams();
  const timeoutMs = getFetchTimeoutMs();
  const callSid = `perf-${Date.now()}-${sampleIndex}-${Math.random().toString(36).slice(2, 8)}`;
  const url = new URL(`${base}/api/exotel/get-vapi-url`);
  url.searchParams.set('From', from);
  url.searchParams.set('To', to);
  url.searchParams.set('CallSid', callSid);
  url.searchParams.set('siteId', siteId);
  const timing = await measureHttpTurn(url.toString(), { method: 'GET' }, timeoutMs);
  if (timing.status >= 400) {
    throw new Error(`/api/exotel/get-vapi-url HTTP ${timing.status}`);
  }
  const parsed = JSON.parse(timing.bodyText || '{}') as {
    url?: string;
    sessionId?: string;
  };
  if (!parsed.url) {
    throw new Error('/api/exotel/get-vapi-url missing url in response');
  }
  return {
    http: {
      status: timing.status,
      ttfbMs: timing.responseFirstByteMs,
      e2eMs: timing.turnEndToEndMs,
    },
    wsUrl: parsed.url,
    sessionId: parsed.sessionId,
  };
}

async function runTelConn01(): Promise<ScenarioResult> {
  if (shouldSkipHttpProbes()) {
    return {
      scenarioId: 'tel-conn-01-get-vapi-url',
      agentVariant: 'telephony',
      success: true,
      errorMessage:
        'SKIPPED: ASKABLE_PERF_SKIP_HTTP=1 (no HTTP probe; stub-only connection metrics).',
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
        `[perf] tel-conn-01-get-vapi-url: sample ${i + 1}/${n} -> ${getPerfBaseUrl()}`
      );
      const r = await requestExotelWsUrl(i);
      if (r.sessionId) sessionIds.push(r.sessionId);
      ttfbSamples.push(r.http.ttfbMs);
      e2eSamples.push(r.http.e2eMs);
    }
    const turns = turnsFromLatencySamples(e2eSamples);
    const events = await readPerfEvents();
    const modelConnectSamples = collectMetricSamples(
      events,
      sessionIds,
      'gemini.upstream.model.connect.ms'
    );
    return {
      scenarioId: 'tel-conn-01-get-vapi-url',
      agentVariant: 'telephony',
      success: true,
      turns,
      segments: buildSegments(turns),
      layerMetrics: [
        layerMetric('tel.get_vapi_url.ms', e2eSamples),
        layerMetric('l1.api.entry_to_session_ready.ms', ttfbSamples),
        layerMetric('upstream.model.connect.ms', modelConnectSamples),
      ],
      connectionSampleMs:
        e2eSamples.reduce((a, b) => a + b, 0) / e2eSamples.length,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      scenarioId: 'tel-conn-01-get-vapi-url',
      agentVariant: 'telephony',
      success: false,
      errorMessage: msg,
      turns: [],
      segments: buildSegments([]),
    };
  }
}

async function runTelConn02Ws(): Promise<ScenarioResult> {
  const n = getSampleCount();
  const wsSamples: number[] = [];
  const setupSamples: number[] = [];
  const sessionIds: string[] = [];
  for (let i = 0; i < n; i++) {
    try {
      const r = await requestExotelWsUrl(i);
      if (r.sessionId) sessionIds.push(r.sessionId);
      perfErrLine(
        `[perf] tel-conn-02-ws-upgrade-and-ready: sample ${i + 1}/${n} -> ${r.wsUrl}`
      );
      const wsMs = await measureWsConnectMs(r.wsUrl);
      wsSamples.push(wsMs);
      setupSamples.push(r.http.e2eMs + wsMs);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return {
        scenarioId: 'tel-conn-02-ws-upgrade-and-ready',
        agentVariant: 'telephony',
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
    scenarioId: 'tel-conn-02-ws-upgrade-and-ready',
    agentVariant: 'telephony',
    success: true,
    turns,
    segments: buildSegments(turns),
    layerMetrics: [
      layerMetric('tel.ws_upgrade.ms', wsSamples),
      layerMetric('tel.call_connection.setup.ms', setupSamples),
      layerMetric('session.connection.setup.ms', setupSamples),
      layerMetric('upstream.model.connect.ms', modelConnectSamples),
    ],
    connectionSampleMs:
      wsSamples.reduce((a, b) => a + b, 0) / wsSamples.length,
  };
}

function skippedTelephonyScenario(
  scenarioId: string,
  reason: string
): ScenarioResult {
  return {
    scenarioId,
    agentVariant: 'telephony',
    success: true,
    errorMessage: `SKIPPED: ${reason}`,
    turns: [],
    segments: buildSegments([]),
  };
}

async function runTelephonyConversationScenario(
  scenarioId: string,
  cycles: number
): Promise<ScenarioResult> {
  if (shouldSkipHttpProbes()) {
    return skippedTelephonyScenario(
      scenarioId,
      'ASKABLE_PERF_SKIP_HTTP=1 (telephony probes disabled).'
    );
  }

  const turns: TurnRecord[] = [];
  const apiTtfbSamples: number[] = [];
  const apiE2eSamples: number[] = [];
  const wsSamples: number[] = [];
  const setupSamples: number[] = [];
  const sessionIds: string[] = [];
  try {
    for (let i = 0; i < cycles; i++) {
      const req = await requestExotelWsUrl(i);
      if (req.sessionId) sessionIds.push(req.sessionId);
      perfErrLine(
        `[perf] ${scenarioId}: cycle ${i + 1}/${cycles} -> ${req.wsUrl}`
      );
      const wsConnectMs = await measureWsConnectMs(req.wsUrl);
      apiTtfbSamples.push(req.http.ttfbMs);
      apiE2eSamples.push(req.http.e2eMs);
      wsSamples.push(wsConnectMs);
      setupSamples.push(req.http.e2eMs + wsConnectMs);

      turns.push({
        turnIndex: i,
        turnType: 'normal',
        toolCallCount: 0,
        toolChainDepth: 0,
        responseFirstByteMs: req.http.ttfbMs,
        turnEndToEndMs: req.http.e2eMs + wsConnectMs,
      });
    }

    const events = await readPerfEvents();
    const modelConnectSamples = collectMetricSamples(
      events,
      sessionIds,
      'gemini.upstream.model.connect.ms'
    );
    const firstAgentSamples = collectMetricSamples(
      events,
      sessionIds,
      'telephony.upstream.first_agent_audio.ms'
    );

    return {
      scenarioId,
      agentVariant: 'telephony',
      success: true,
      turns,
      segments: buildSegments(turns),
      layerMetrics: [
        layerMetric('tel.get_vapi_url.ms', apiE2eSamples),
        layerMetric('tel.ws_upgrade.ms', wsSamples),
        layerMetric('tel.call_connection.setup.ms', setupSamples),
        layerMetric('upstream.model.connect.ms', modelConnectSamples),
        layerMetric('tel.first_agent_audio.ms', firstAgentSamples),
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
    const firstAgentSamples = collectMetricSamples(
      events,
      sessionIds,
      'telephony.upstream.first_agent_audio.ms'
    );

    return {
      scenarioId,
      agentVariant: 'telephony',
      success: false,
      errorMessage: msg,
      turns,
      segments: buildSegments(turns),
      layerMetrics: [
        layerMetric('tel.get_vapi_url.ms', apiE2eSamples),
        layerMetric('tel.ws_upgrade.ms', wsSamples),
        layerMetric('tel.call_connection.setup.ms', setupSamples),
        layerMetric('upstream.model.connect.ms', modelConnectSamples),
        layerMetric('tel.first_agent_audio.ms', firstAgentSamples),
      ],
    };
  }
}

export async function runTelephonyRegressionSuite(): Promise<ScenarioResult[]> {
  perfErrLine('[perf] telephony-regression-suite: connection probes…');
  const conn1 = await runTelConn01();
  const conn2 = await runTelConn02Ws();
  perfErrLine('[perf] telephony-regression-suite: live conversation scenarios…');

  return [
    conn1,
    conn2,
    await runTelephonyConversationScenario('tel-conv-01-first-agent-audio', 3),
    await runTelephonyConversationScenario('tel-conv-02-turn-e2e-latency', 4),
    await runTelephonyConversationScenario('tel-conv-03-extended-call-stability', 8),
  ];
}
