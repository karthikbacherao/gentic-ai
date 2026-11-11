import type { ProblemIdea } from '@/lib/ideation/artifacts/backlog-schema';
import type { ScoredIdea, TriageVectorScores } from '@/lib/ideation/artifacts/triage-schema';

/** Internal weights — never expose in UI. */
const WEIGHTS = {
  painSeverity: 0.35,
  frequency: 0.25,
  wtpAcv: 0.25,
  founderFit: 0.15,
} as const;

export type TriageScoreInput = {
  ideas: ProblemIdea[];
  acvFloorUsd: number;
  domainKeywords?: string[];
  founderDomainOverlap?: number; // 1–10
};

function clamp(n: number, min = 1, max = 10): number {
  return Math.max(min, Math.min(max, n));
}

function textBlob(idea: ProblemIdea): string {
  return `${idea.title} ${idea.painSummary} ${idea.sourceNotes || ''} ${idea.tags.join(' ')}`.toLowerCase();
}

function heuristicVectors(
  idea: ProblemIdea,
  input: TriageScoreInput,
): TriageVectorScores {
  const text = textBlob(idea);
  let pain = 5;
  let frequency = 5;
  let wtp = 5;
  let fit = input.founderDomainOverlap ?? 6;

  if (/daily|every day|hours?\/week|burn(ing)? out/.test(text)) {
    pain += 2;
    frequency += 2;
  }
  if (/weekly|recurring|ops|operations|manual/.test(text)) {
    frequency += 1;
    pain += 1;
  }
  if (/\$|budget|invoice|acv|arr|spend|leakage|cost/.test(text)) {
    wtp += 2;
    pain += 1;
  }
  if (/compliance|audit|deadline|penalty|regulation/.test(text)) {
    pain += 1;
    wtp += 1;
  }
  if (/nice to have|maybe|curious/.test(text)) {
    pain -= 2;
    frequency -= 1;
  }

  const keywords = input.domainKeywords || [];
  for (const kw of keywords) {
    if (kw && text.includes(kw.toLowerCase())) fit += 1;
  }

  if (idea.sources.includes('g2_capterra') || idea.sources.includes('reddit_forum')) {
    frequency += 1;
  }
  if (idea.sources.includes('founder_field_audit') || idea.sources.includes('founder_peer_interview')) {
    fit += 1;
    pain += 1;
  }

  return {
    painSeverity: clamp(pain),
    frequency: clamp(frequency),
    wtpAcv: clamp(wtp),
    founderFit: clamp(fit),
  };
}

function compositeOf(v: TriageVectorScores): number {
  const raw =
    WEIGHTS.painSeverity * v.painSeverity +
    WEIGHTS.frequency * v.frequency +
    WEIGHTS.wtpAcv * v.wtpAcv +
    WEIGHTS.founderFit * v.founderFit;
  return Math.round(raw * 10) / 10;
}

function estimateAcv(text: string, floor: number): number | undefined {
  const match = text.match(/\$\s?(\d{1,3}(?:,\d{3})*(?:k)?|\d+k)/i);
  if (!match) return undefined;
  const raw = match[1].toLowerCase().replace(/,/g, '');
  if (raw.endsWith('k')) return Number(raw.slice(0, -1)) * 1000;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(n, floor) : undefined;
}

export function scoreBacklogForTriage(input: TriageScoreInput): ScoredIdea[] {
  const scored = input.ideas.map((idea) => {
    const vectors = heuristicVectors(idea, input);
    const composite = compositeOf(vectors);
    const text = textBlob(idea);
    const acvEstimateUsd = estimateAcv(text, input.acvFloorUsd);
    const insights: string[] = [];
    let status: ScoredIdea['status'] = 'shortlisted_eligible';
    let disqualifyReason: string | undefined;

    if (vectors.wtpAcv <= 3 || (acvEstimateUsd !== undefined && acvEstimateUsd < input.acvFloorUsd)) {
      status = 'disqualified';
      disqualifyReason = 'WTP / ACV signal below search boundary floor';
      insights.push('Budget signals look too weak for the locked ACV floor.');
    } else if (vectors.frequency <= 3 && vectors.painSeverity <= 4) {
      status = 'disqualified';
      disqualifyReason = 'Pain frequency too low for continuous ops product';
      insights.push('Pain appears episodic rather than operationally recurring.');
    } else {
      if (vectors.painSeverity >= 8) insights.push('High reported pain severity.');
      if (vectors.frequency >= 7) insights.push('Appears frequent enough to justify workflow tooling.');
      if (vectors.founderFit >= 7) insights.push('Strong overlap with founder domain edge.');
    }

    return {
      ideaId: idea.id,
      title: idea.title,
      vectors,
      composite,
      status,
      disqualifyReason,
      insights,
      acvEstimateUsd,
    };
  });

  return scored.sort((a, b) => b.composite - a.composite);
}
