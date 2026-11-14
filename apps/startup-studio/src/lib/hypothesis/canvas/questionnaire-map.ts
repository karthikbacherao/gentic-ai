import { businessPathwayQuestions } from '@/cms/hypothesis-questionnaires';
import type { LeanCanvasDraft } from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import {
  leanCanvasBlockQuestions,
} from '@/cms/hypothesis-questionnaires';
import type { CanvasBlockKey } from '@/lib/hypothesis/artifacts/lean-canvas-schema';

export function businessAnswersFromDraft(draft: LeanCanvasDraft): Record<string, string> {
  const id = draft.businessPathwayId;
  if (id === 'B1_lean_canvas_nfx') {
    return {
      moatsImmediate: (draft.b1?.moats?.immediate || []).join('\n'),
      moatsLongRun: (draft.b1?.moats?.longRun || []).join('\n'),
    };
  }
  if (id === 'B2_osterwalder_bmc' && draft.b2) {
    return { ...draft.b2 } as Record<string, string>;
  }
  if (id === 'B3_sequoia_unit_econ' && draft.b3) {
    return {
      tamNarrative: draft.b3.tamNarrative || '',
      ndrTargetPercent: String(draft.b3.ndrTargetPercent ?? ''),
      cacPaybackMonths: String(draft.b3.cacPaybackMonths ?? ''),
      grossMarginTargetPercent: String(draft.b3.grossMarginTargetPercent ?? ''),
      pathTo100mArr: draft.b3.pathTo100mArr || '',
      year1SomArrUsd: String(draft.b3.year1SomArrUsd ?? ''),
    };
  }
  if (id === 'B4_yc_default_alive' && draft.b4) {
    return {
      monthlyBurnUsd: String(draft.b4.monthlyBurnUsd ?? ''),
      wowGrowthPercent: String(draft.b4.wowGrowthPercent ?? ''),
      monthsToRamen: String(draft.b4.monthsToRamen ?? ''),
      personalRunwayMonths: String(draft.b4.personalRunwayMonths ?? ''),
      ramenRevenueTargetUsd: String(draft.b4.ramenRevenueTargetUsd ?? ''),
      notes: draft.b4.notes || '',
    };
  }
  return {};
}

export function applyBusinessAnswers(
  draft: LeanCanvasDraft,
  answers: Record<string, string>,
): LeanCanvasDraft {
  const id = draft.businessPathwayId;
  const lines = (key: string) =>
    (answers[key] || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  const num = (key: string, fallback: number) => {
    const n = Number(answers[key]);
    return Number.isFinite(n) ? n : fallback;
  };

  if (id === 'B1_lean_canvas_nfx') {
    return {
      ...draft,
      b1: {
        blocks: draft.b1?.blocks || [],
        moats: {
          immediate: lines('moatsImmediate'),
          longRun: lines('moatsLongRun'),
        },
      },
    };
  }
  if (id === 'B2_osterwalder_bmc') {
    return {
      ...draft,
      b2: {
        keyPartners: answers.keyPartners || '',
        keyActivities: answers.keyActivities || '',
        keyResources: answers.keyResources || '',
        valuePropositions: answers.valuePropositions || '',
        customerRelationships: answers.customerRelationships || '',
        channels: answers.channels || '',
        customerSegments: answers.customerSegments || '',
        costStructure: answers.costStructure || '',
        revenueStreams: answers.revenueStreams || '',
      },
    };
  }
  if (id === 'B3_sequoia_unit_econ') {
    return {
      ...draft,
      b3: {
        tamNarrative: answers.tamNarrative || '',
        ndrTargetPercent: num('ndrTargetPercent', 110),
        cacPaybackMonths: num('cacPaybackMonths', 4),
        grossMarginTargetPercent: num('grossMarginTargetPercent', 85),
        pathTo100mArr: answers.pathTo100mArr || '',
        year1SomArrUsd: num('year1SomArrUsd', 0),
      },
    };
  }
  if (id === 'B4_yc_default_alive') {
    return {
      ...draft,
      b4: {
        monthlyBurnUsd: num('monthlyBurnUsd', 0),
        wowGrowthPercent: num('wowGrowthPercent', 5),
        monthsToRamen: num('monthsToRamen', 6),
        personalRunwayMonths: num('personalRunwayMonths', 8),
        ramenRevenueTargetUsd: num('ramenRevenueTargetUsd', 8000),
        notes: answers.notes || '',
      },
    };
  }
  return draft;
}

/** Seed blockAnswers from generated body markdown (first question gets full body). */
export function seedBlockAnswersFromBlocks(
  draft: LeanCanvasDraft,
): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = { ...(draft.blockAnswers || {}) };
  for (const block of draft.b1?.blocks || []) {
    if (out[block.key] && Object.values(out[block.key]).some((v) => v.trim())) continue;
    const fields = leanCanvasBlockQuestions[block.key as CanvasBlockKey]?.fields;
    if (!fields?.[0] || !block.bodyMarkdown?.trim()) continue;
    out[block.key] = { [fields[0].id]: block.bodyMarkdown.trim() };
  }
  return out;
}

export function businessPathwayFieldCount(pathway: LeanCanvasDraft['businessPathwayId']): number {
  return businessPathwayQuestions[pathway].fields.length;
}
