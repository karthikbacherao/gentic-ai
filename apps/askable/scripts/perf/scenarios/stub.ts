/**
 * Stub scenarios for AS-PERF-3-8 until AS-PERF-3-9 wires real website/telephony flows.
 * Produces deterministic-ish synthetic latency samples for framework validation.
 */

import type { AgentVariant, ScenarioResult, TurnRecord, TurnType } from '../types';
import { buildSegments, toolOverheadDeltaMs } from '../core/segments';

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleMs(rng: () => number, base: number, jitter: number): number {
  return Math.max(0, base + (rng() - 0.5) * 2 * jitter);
}

export interface StubScenarioOptions {
  scenarioId: string;
  agentVariant: AgentVariant;
  seed?: number;
  turnCount?: number;
  toolTurnEvery?: number;
}

export function runStubScenario(opts: StubScenarioOptions): ScenarioResult {
  const {
    scenarioId,
    agentVariant,
    seed = 42,
    turnCount = 12,
    toolTurnEvery = 4,
  } = opts;
  const rng = mulberry32(seed);
  const baseTtfb = agentVariant === 'website' ? 180 : 220;
  const baseE2e = agentVariant === 'website' ? 420 : 480;
  const toolExtra = 350;

  const turns: TurnRecord[] = [];
  for (let i = 0; i < turnCount; i++) {
    const isTool = i > 0 && i % toolTurnEvery === 0;
    const turnType: TurnType = isTool ? 'tool_call' : 'normal';
    const ttfb = sampleMs(
      rng,
      baseTtfb + (isTool ? toolExtra * 0.4 : 0),
      40
    );
    const e2e = sampleMs(
      rng,
      baseE2e + (isTool ? toolExtra : 0),
      80
    );
    turns.push({
      turnIndex: i,
      turnType,
      toolCallCount: isTool ? 1 + Math.floor(rng() * 2) : 0,
      toolChainDepth: isTool ? 1 : 0,
      responseFirstByteMs: ttfb,
      turnEndToEndMs: e2e,
    });
  }

  const segments = buildSegments(turns);
  const overhead = toolOverheadDeltaMs(turns);

  return {
    scenarioId,
    agentVariant,
    success: true,
    turns,
    segments,
    connectionSampleMs: sampleMs(rng, agentVariant === 'website' ? 450 : 2100, 100),
  };
}

/** Quick stub suites only (see AS-PERF-3-9 for `website-regression-suite` / `telephony-regression-suite`). */
export const STUB_SCENARIOS: Record<
  string,
  { agentVariant: AgentVariant; scenarioId: string }
> = {
  website: { agentVariant: 'website', scenarioId: 'stub-website-multi-turn' },
  telephony: { agentVariant: 'telephony', scenarioId: 'stub-telephony-multi-turn' },
};
