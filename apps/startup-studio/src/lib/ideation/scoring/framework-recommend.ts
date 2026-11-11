import type { IdeationFrameworkId } from '@/lib/ideation/artifacts/framework-schema';

export type FrameworkRecommendInput = {
  primaryArchetype?: string;
  competencyGaps?: string[];
  techSuperpower?: string;
  valueVector?: string;
  buyerClass?: string;
  domainTenureYears?: number;
  mirrorText?: string;
};

export type FrameworkRecommendResult = {
  primary: IdeationFrameworkId;
  secondary?: IdeationFrameworkId;
  rationaleMarkdown: string;
};

const ALL: IdeationFrameworkId[] = [
  'unbundling_jtbd',
  'schlep_blindness',
  'tech_shift',
  'regulatory_shift',
  'value_chain_friction',
];

function scoreFrameworks(input: FrameworkRecommendInput): Record<IdeationFrameworkId, number> {
  const scores: Record<IdeationFrameworkId, number> = {
    unbundling_jtbd: 2,
    schlep_blindness: 1,
    tech_shift: 1,
    regulatory_shift: 0,
    value_chain_friction: 0,
  };

  const mirror = (input.mirrorText || '').toLowerCase();
  const gaps = input.competencyGaps || [];

  if ((input.domainTenureYears ?? 0) >= 5) {
    scores.unbundling_jtbd += 2;
  }
  if (input.primaryArchetype === 'tech_driven' || input.techSuperpower === 'technical_architect') {
    scores.tech_shift += 3;
  }
  if (input.valueVector === 'risk_compliance') {
    scores.regulatory_shift += 4;
  }
  if (
    input.buyerClass === 'enterprise' ||
    input.buyerClass === 'mid_market' ||
    mirror.includes('marketplace') ||
    mirror.includes('multi-stakeholder')
  ) {
    scores.value_chain_friction += 2;
  }
  if (
    mirror.includes('agency') ||
    mirror.includes('spreadsheet') ||
    mirror.includes('manual') ||
    mirror.includes('messy')
  ) {
    scores.schlep_blindness += 3;
  }
  if (gaps.includes('gtm')) {
    scores.unbundling_jtbd += 1;
  }

  return scores;
}

export function recommendFramework(input: FrameworkRecommendInput): FrameworkRecommendResult {
  const scores = scoreFrameworks(input);
  const ranked = [...ALL].sort((a, b) => scores[b] - scores[a]);
  const primary = ranked[0];
  const secondary = ranked[1] !== primary ? ranked[1] : undefined;

  const archetype = input.primaryArchetype || 'your archetype';
  const value = input.valueVector || 'your value vector';
  const rationaleMarkdown = [
    `Based on Phase 1 signals (${archetype}, ${value}), the workspace recommends **${primary.replace(/_/g, ' ')}** as the primary ideation pathway.`,
    secondary
      ? `A strong secondary path is **${secondary.replace(/_/g, ' ')}** if the primary pathway stalls.`
      : '',
    'You can override the recommendation — the pathway should match your edge, not a forced default.',
  ]
    .filter(Boolean)
    .join('\n\n');

  return { primary, secondary, rationaleMarkdown };
}
