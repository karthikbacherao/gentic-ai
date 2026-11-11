import type { ProblemIdea } from '@/lib/ideation/artifacts/backlog-schema';
import type { HypothesisMatrixDraft } from '@/lib/ideation/artifacts/phase2-master-schema';
import { answerFor } from '@/lib/ideation/discovery/framework-questionnaire';

export type PrefillHypothesesInput = {
  shortlistedIdeaIds: string[];
  ideas: ProblemIdea[];
  probes?: Array<{ id: string; prompt: string; answer?: string }>;
  frameworkLabel?: string;
  grid?: {
    acvFloorUsd?: number;
    targetBuyerClass?: string;
    targetVertical?: string;
  };
};

function firstSentence(text: string, fallback: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return fallback;
  const cut = cleaned.split(/(?<=[.!?])\s+/)[0] || cleaned;
  return cut.slice(0, 280);
}

function synthesizeMechanism(idea: ProblemIdea, frameworkLabel: string): string {
  const base = idea.draftStatement || idea.finalStatement || idea.painSummary;
  if (/mechanism|automate|connector|ingest|workflow/i.test(base)) {
    return firstSentence(base, `${frameworkLabel} mechanism for ${idea.title}`);
  }
  return `A focused workflow product that removes the recurring workaround behind “${idea.title}” without rip-and-replacing the incumbent stack (${frameworkLabel}).`;
}

function synthesizeUvp(idea: ProblemIdea): string {
  const pain = idea.painSummary;
  const hours = pain.match(/(\d+)\+?\s*hours?/i)?.[1];
  if (hours) {
    return `Cut the “${idea.title}” workload from ~${hours} hours toward a sub-hour exception-clearing loop while staying inside the buyer’s current tools.`;
  }
  return `Make “${idea.title}” a bounded, weekly job buyers can finish without spreadsheet / agency duct-tape.`;
}

function synthesizeFalsificationGate(idea: ProblemIdea): string {
  const noun = idea.title.toLowerCase();
  return `Pass Gate: ≥ 60% of 10 interviews verify weekly recurring pain around ${noun} without prompting, and name a current workaround they already hire.`;
}

function estimateAcv(idea: ProblemIdea, floor?: number): number {
  const floorUsd = floor && floor > 0 ? floor : 10_000;
  if (idea.isTarpit) return floorUsd;
  // Mild uplift above floor for serious B2B ops pain; founder can edit.
  return Math.round(floorUsd * 1.5);
}

function synthesizeIcp(
  idea: ProblemIdea,
  probes: PrefillHypothesesInput['probes'],
  grid: PrefillHypothesesInput['grid'],
): string {
  const who = answerFor(probes || [], 'q_who_feels_pain');
  if (who) return firstSentence(who, who);
  const buyer = grid?.targetBuyerClass || 'Mid-market buyers';
  const vertical = grid?.targetVertical || 'the target vertical';
  return `${buyer} operators in ${vertical} who feel “${idea.title}” weekly`;
}

function synthesizeStatusQuo(
  idea: ProblemIdea,
  probes: PrefillHypothesesInput['probes'],
): string {
  const spend = answerFor(probes || [], 'q_status_quo_spend');
  if (spend) return firstSentence(spend, spend);
  if (/spreadsheet|excel|slack|agency|contractor|suite|los/i.test(idea.painSummary)) {
    return firstSentence(idea.painSummary, idea.painSummary);
  }
  return `Manual workaround / spreadsheet / agency duct-tape around “${idea.title}” (edit with the real hire).`;
}

/**
 * Prefill editable hypothesis matrices from shortlisted discovery ideas + questionnaire answers.
 * Founders can override every field before Phase 2 lock.
 */
export function prefillHypothesisMatrices(
  input: PrefillHypothesesInput,
): HypothesisMatrixDraft[] {
  const ideasById = new Map((input.ideas || []).map((idea) => [idea.id, idea]));
  const frameworkLabel = input.frameworkLabel || 'the selected pathway';

  return (input.shortlistedIdeaIds || []).map((ideaId, index) => {
    const idea = ideasById.get(ideaId);
    const title = idea?.title || `Hypothesis ${index + 1}`;
    const quantifiedPain =
      idea?.painSummary ||
      idea?.draftStatement ||
      'Describe the recurring quantified pain (who, frequency, consequence).';

    return {
      hypothesisId: `hyp_${ideaId}`,
      ideaId,
      title,
      targetIcp: idea
        ? synthesizeIcp(idea, input.probes, input.grid)
        : input.grid?.targetBuyerClass || '',
      quantifiedPain,
      statusQuo: idea
        ? synthesizeStatusQuo(idea, input.probes)
        : '',
      proposedMechanism: idea
        ? synthesizeMechanism(idea, frameworkLabel)
        : '',
      uvp: idea ? synthesizeUvp(idea) : '',
      estimatedAcvUsd: idea
        ? estimateAcv(idea, input.grid?.acvFloorUsd)
        : input.grid?.acvFloorUsd,
      falsificationGate: idea
        ? synthesizeFalsificationGate(idea)
        : 'Pass Gate: ≥ 60% of 10 interviews verify weekly recurring pain without prompting',
      pricingModelNotes: '',
    };
  });
}
