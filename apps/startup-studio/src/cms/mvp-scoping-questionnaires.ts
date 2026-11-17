/**
 * Pathway-specific calibration questions for Phase 7.1.1 / 7.1.2.
 */

import type { ScopingPathwayId } from '@/lib/mvp/pathways/types';

export type MvpQuestionnaireField = {
  id: string;
  label: string;
  helper?: string;
  multiline?: boolean;
  minRows?: number;
};

export const boundaryPathwayQuestions: Record<
  ScopingPathwayId,
  { title: string; intro: string; fields: MvpQuestionnaireField[] }
> = {
  S1: {
    title: 'Calibrate the YC wedge',
    intro:
      'Name the single hair-on-fire job this MVP must kill. Everything else waits for v1.1+.',
    fields: [
      {
        id: 'wedgeStatement',
        label: 'What is the one acute bottleneck this MVP removes?',
        helper: 'One sentence. Prefer the landing-page promise that already converted.',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'validatedLearningGoal',
        label: 'What Build–Measure–Learn question does this MVP close?',
        multiline: true,
        minRows: 2,
      },
      {
        id: 'verticalSliceStatement',
        label: 'Optional: input → output loop you refuse to orphan',
        helper: 'Even on S1, name the vertical slice so you don’t ship an engine with no UI.',
        multiline: true,
        minRows: 2,
      },
    ],
  },
  S2: {
    title: 'Calibrate the vertical slice',
    intro: 'Describe the end-to-end input→output vehicle before listing features.',
    fields: [
      {
        id: 'verticalSliceStatement',
        label: 'What is the day-1 input → output loop?',
        helper: 'e.g. Upload lease PDF → flagged risk export emailed to EB.',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'wedgeStatement',
        label: 'Which hair-on-fire job does that loop serve?',
        multiline: true,
        minRows: 2,
      },
      {
        id: 'validatedLearningGoal',
        label: 'What must Soft Launch measure on that loop?',
        multiline: true,
        minRows: 2,
      },
    ],
  },
  S3: {
    title: 'Calibrate the learning goal',
    intro: 'Tie the MVP to remaining Top 3 RATs from Phase 5.',
    fields: [
      {
        id: 'validatedLearningGoal',
        label: 'Which RAT(s) must this MVP falsify or confirm?',
        helper: 'Reference RAT ids from Hypothesis if you have them.',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'wedgeStatement',
        label: 'Wedge job tied to that learning loop',
        multiline: true,
        minRows: 2,
      },
      {
        id: 'verticalSliceStatement',
        label: 'Smallest vertical slice that completes BML',
        multiline: true,
        minRows: 2,
      },
    ],
  },
  S4: {
    title: 'Calibrate the 4-risk focus',
    intro: 'Call out which Cagan risk is most likely to kill the MVP if ignored.',
    fields: [
      {
        id: 'wedgeStatement',
        label: 'Primary value risk — who gets what outcome?',
        multiline: true,
        minRows: 2,
      },
      {
        id: 'validatedLearningGoal',
        label: 'Biggest usability / feasibility / viability open question',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'verticalSliceStatement',
        label: 'Feasible slice you can ship in ≤45 days',
        multiline: true,
        minRows: 2,
      },
    ],
  },
};

export const candidatesPathwayIntros: Record<ScopingPathwayId, string> = {
  S1: 'Confirm the wedge, seed Must-Haves from landing promises, draft FEATs, attach journeys, then pre-prune toward budget.',
  S2: 'Draft UJ-01 / UJ-02 first (5–7 steps), assign or create a FEAT per step, fill glue gaps, then credit-prune.',
  S3: 'Build a RAT × feature coverage matrix; keep rows that test Top 3 RATs or activation; then journeys + prune.',
  S4: 'Score candidates 1–5 on Value / Usability / Feasibility / Viability; keep the high-scoring feasible set.',
};
