import { capabilityFrameworkBenchmarks } from '@/cms/founder-fit';
import type { Stage1ProfileDraft } from '@/lib/founder-fit/artifacts/stage1-schema';
import {
  COMPETENCY_IDS,
  type CompetencyId,
  type Stage3CapabilityComplete,
} from '@/lib/founder-fit/artifacts/stage3-schema';
import { deriveResumeSignals, type ResumeSignals } from './resume-signals';
import { buildMitigationPlaybook } from './mitigation';

export type CompetencyBand = 'superpower' | 'core' | 'gap';

export type CompetencyScoreRow = {
  id: CompetencyId;
  self: number;
  resumeSignal: number;
  frameworkBenchmark: number;
  verified: number;
  band: CompetencyBand;
};

export type CompetencyScoreResult = {
  rows: CompetencyScoreRow[];
  classified: {
    superpowers: CompetencyId[];
    core: CompetencyId[];
    gaps: CompetencyId[];
  };
  resumeSignals: ResumeSignals;
  playbook: Array<{ gap: CompetencyId; channel: string; action: string }>;
  diagnosticSummary: string;
};

export function bandForVerified(verified: number): CompetencyBand {
  if (verified >= 8.5) return 'superpower';
  if (verified >= 6.5) return 'core';
  return 'gap';
}

/**
 * Verified = [(Self×0.3)+(ResumeSignal×0.4)+(FrameworkBenchmark×0.3)]×2
 * Self / resume / framework are on 1–5; verified lands on ~1–10.
 */
export function computeVerifiedScore(input: {
  self: number;
  resumeSignal: number;
  frameworkBenchmark: number;
}): number {
  const mixed =
    input.self * 0.3 + input.resumeSignal * 0.4 + input.frameworkBenchmark * 0.3;
  return Number((mixed * 2).toFixed(2));
}

export function scoreCompetencies(input: {
  draft: Stage3CapabilityComplete;
  stage1: Stage1ProfileDraft;
}): CompetencyScoreResult {
  const resumeSignals = deriveResumeSignals(input.stage1);
  const rows: CompetencyScoreRow[] = COMPETENCY_IDS.map((id) => {
    const self = input.draft.selfEvals[id];
    const resumeSignal = resumeSignals[id];
    const frameworkBenchmark = capabilityFrameworkBenchmarks[id] ?? 3;
    const verified = computeVerifiedScore({ self, resumeSignal, frameworkBenchmark });
    return {
      id,
      self,
      resumeSignal,
      frameworkBenchmark,
      verified,
      band: bandForVerified(verified),
    };
  });

  const classified = {
    superpowers: rows.filter((r) => r.band === 'superpower').map((r) => r.id),
    core: rows.filter((r) => r.band === 'core').map((r) => r.id),
    gaps: rows.filter((r) => r.band === 'gap').map((r) => r.id),
  };

  const playbook = buildMitigationPlaybook(classified.gaps);

  return {
    rows,
    classified,
    resumeSignals,
    playbook,
    diagnosticSummary: `Superpowers: ${classified.superpowers.length || 'none'}; core: ${classified.core.length}; gaps: ${classified.gaps.length}. Mitigations attached for each gap.`,
  };
}
