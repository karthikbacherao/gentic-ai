import type { Stage1ProfileDraft } from '@/lib/founder-fit/artifacts/stage1-schema';
import {
  generateMindsetProbes,
  type GeneratedProbe,
  type Stage1ProbeContext,
} from './rule-engine';

export function stage1DraftToProbeContext(draft: Stage1ProfileDraft): Stage1ProbeContext {
  return {
    functionalSuperpower: draft.baselines?.functionalSuperpower ?? null,
    warmNetworkBand: draft.baselines?.warmNetworkBand ?? null,
    commitmentLevel: draft.baselines?.commitmentLevel ?? null,
    ventureArchetype: draft.governance?.ventureArchetype ?? null,
    pushbackIntensity: draft.agentMode?.pushbackIntensity ?? null,
    domainTenureText: draft.mirror?.domainTenure ?? null,
    techStackText: draft.mirror?.techStack ?? null,
  };
}

export function probesFromStage1Draft(draft: Stage1ProfileDraft): GeneratedProbe[] {
  return generateMindsetProbes(stage1DraftToProbeContext(draft));
}
