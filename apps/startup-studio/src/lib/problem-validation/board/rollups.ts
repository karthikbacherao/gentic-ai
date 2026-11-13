import type {
  BoardRollups,
  FunnelMetrics,
  InterviewRecord,
} from '@/lib/problem-validation/artifacts/board-schema';

export function computeBoardRollups(input: {
  interviews: InterviewRecord[];
  funnelByExperiment?: FunnelMetrics[];
}): BoardRollups {
  const interviews = input.interviews ?? [];
  const passed = interviews.filter((row) => row.momTestPass);
  const rejected = interviews.filter((row) => !row.momTestPass);
  const outOfNetworkPassed = passed.filter((row) => row.networkType === 'cold_out_of_network');
  const strongPain = passed.filter((row) => row.evidence?.icpFit === 'strong');
  const artifacts = interviews.filter((row) => row.artifactShared).length;
  const pilotOptIn = passed.filter((row) => row.pilotOptIn).length;

  const disqualified = new Set<string>();
  for (const row of interviews) {
    if (row.evidence?.icpFit === 'disqualified') {
      disqualified.add(row.segmentId);
    }
  }

  const passedCount = passed.length;
  const oonRatio = passedCount === 0 ? 0 : (outOfNetworkPassed.length / passedCount) * 100;
  const strongPainPct = passedCount === 0 ? 0 : (strongPain.length / passedCount) * 100;

  return {
    callsCompleted: interviews.length,
    passedMomTestCount: passedCount,
    rejectedCount: rejected.length,
    outOfNetworkPassedCount: outOfNetworkPassed.length,
    outOfNetworkRatioPercent: Math.round(oonRatio * 10) / 10,
    strongPainPercentAmongPassed: Math.round(strongPainPct * 10) / 10,
    artifactsSecuredCount: artifacts,
    pilotOptInCount: pilotOptIn,
    disqualifiedSegmentIds: [...disqualified],
  };
}
