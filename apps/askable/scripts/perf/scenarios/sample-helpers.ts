import type { TurnRecord } from '../types';

/** Map repeated latency samples (ms) into turn records for segment stats. */
export function turnsFromLatencySamples(samples: number[]): TurnRecord[] {
  return samples.map((ms, i) => ({
    turnIndex: i,
    turnType: 'normal' as const,
    toolCallCount: 0,
    toolChainDepth: 0,
    responseFirstByteMs: ms,
    turnEndToEndMs: ms,
  }));
}
