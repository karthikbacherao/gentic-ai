import type { BoardRollups } from '@/lib/problem-validation/artifacts/board-schema';
import type {
  ExitGateCriterion,
  FrictionPoint,
  SynthesisDraft,
} from '@/lib/problem-validation/artifacts/phase4-master-schema';

export const EXIT_GATE_DEFAULTS = {
  /**
   * Temporary testing floor.
   * When `ignorePhase1InterviewFloor` is true, Phase 1 raised floors (e.g. 8/15/35)
   * are ignored and this value is used. Set `minPassedInterviews` back to 15 and
   * `ignorePhase1InterviewFloor` to false before production.
   */
  minPassedInterviews: 3,
  ignorePhase1InterviewFloor: true,
  minOutOfNetworkRatio: 0.5,
  minStrongPainAmongPassed: 0.6,
  minFrictionPoints: 3,
  minArtifacts: 3,
} as const;

/** Effective interview floor for gates / quotas (honors testing override). */
export function resolveInterviewFloor(phase1Floor?: number): number {
  if (EXIT_GATE_DEFAULTS.ignorePhase1InterviewFloor) {
    return EXIT_GATE_DEFAULTS.minPassedInterviews;
  }
  return Math.max(
    EXIT_GATE_DEFAULTS.minPassedInterviews,
    phase1Floor ?? EXIT_GATE_DEFAULTS.minPassedInterviews,
  );
}

export type ExitGateInput = {
  rollups: BoardRollups;
  frictions: FrictionPoint[];
  interviewFloor?: number;
  targetAcvFloorUsd?: number;
  /** Annualized extracted hard costs (USD) */
  extractedAnnualLossUsd?: number;
  founderConfirmedAnnualLossUsd?: { min: number; max: number };
};

export type ExitGateResult = {
  passed: boolean;
  criteria: ExitGateCriterion[];
};

function economicPainPassed(input: ExitGateInput): { passed: boolean; actual: string } {
  const floor = input.targetAcvFloorUsd;
  if (floor == null || floor <= 0) {
    return { passed: true, actual: 'No Phase 3 ACV floor — skipped' };
  }

  const extracted = input.extractedAnnualLossUsd ?? 0;
  const confirmedMax = input.founderConfirmedAnnualLossUsd?.max ?? 0;
  const confirmedMin = input.founderConfirmedAnnualLossUsd?.min ?? 0;
  const either = extracted >= floor || confirmedMax >= floor || confirmedMin >= floor;

  return {
    passed: either,
    actual: `extracted≈$${Math.round(extracted)}; confirmed $${confirmedMin}–$${confirmedMax} vs ACV floor $${floor}`,
  };
}

export function evaluateExitGate(input: ExitGateInput): ExitGateResult {
  const minInterviews = resolveInterviewFloor(input.interviewFloor);
  const passedCount = input.rollups.passedMomTestCount;
  const oonRatio = input.rollups.outOfNetworkRatioPercent / 100;
  const painPct = input.rollups.strongPainPercentAmongPassed / 100;
  const frictionCount = input.frictions.length;
  const artifacts = input.rollups.artifactsSecuredCount;
  const artifactPass = artifacts >= EXIT_GATE_DEFAULTS.minArtifacts;
  const economic = economicPainPassed(input);

  const criteria: ExitGateCriterion[] = [
    {
      id: 'quality_gated_interviews',
      label: 'Quality-gated interviews',
      required: `≥ ${minInterviews}`,
      actual: String(passedCount),
      passed: passedCount >= minInterviews,
    },
    {
      id: 'out_of_network',
      label: 'Out-of-network among passed',
      required: `> ${EXIT_GATE_DEFAULTS.minOutOfNetworkRatio * 100}%`,
      actual: `${input.rollups.outOfNetworkRatioPercent}%`,
      passed: oonRatio > EXIT_GATE_DEFAULTS.minOutOfNetworkRatio,
    },
    {
      id: 'strong_pain',
      label: 'Unprompted / strong pain among passed',
      required: `> ${EXIT_GATE_DEFAULTS.minStrongPainAmongPassed * 100}%`,
      actual: `${input.rollups.strongPainPercentAmongPassed}%`,
      passed: painPct > EXIT_GATE_DEFAULTS.minStrongPainAmongPassed,
    },
    {
      id: 'friction_points',
      label: 'Universal friction points',
      required: `≥ ${EXIT_GATE_DEFAULTS.minFrictionPoints}`,
      actual: String(frictionCount),
      passed: frictionCount >= EXIT_GATE_DEFAULTS.minFrictionPoints,
    },
    {
      id: 'economic_pain',
      label: 'Quantified economic pain',
      required: 'Extracted and/or founder-confirmed ≥ Phase 3 ACV floor',
      actual: economic.actual,
      passed: economic.passed,
    },
    {
      id: 'artifacts',
      label: 'Workflow artifacts',
      required: `≥ ${EXIT_GATE_DEFAULTS.minArtifacts}`,
      actual: String(artifacts),
      passed: artifactPass,
    },
  ];

  return {
    passed: criteria.every((c) => c.passed),
    criteria,
  };
}

export function synthesisHasMinFrictions(draft: SynthesisDraft): boolean {
  return (
    draft.universalFrictionPoints.filter(
      (f) => f.title.trim() && f.detail.trim() && f.switchingTrigger.trim(),
    ).length >= EXIT_GATE_DEFAULTS.minFrictionPoints
  );
}
