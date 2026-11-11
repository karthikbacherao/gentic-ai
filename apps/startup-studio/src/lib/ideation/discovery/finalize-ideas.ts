import type { ProblemIdea } from '@/lib/ideation/artifacts/backlog-schema';

/**
 * Produce final data-driven statements after research enrichment.
 * Founder drafts keep identity; research ideas become final with citation notes.
 */
export function finalizeDiscoveryIdeas(ideas: ProblemIdea[]): ProblemIdea[] {
  const researchEvidence = ideas
    .filter(
      (idea) =>
        idea.sources.includes('agent_synthesis') ||
        idea.sources.includes('g2_capterra') ||
        idea.sources.includes('reddit_forum') ||
        idea.sources.includes('custom_research') ||
        idea.sources.includes('regulatory_monitor'),
    )
    .map((idea) => idea.painSummary)
    .slice(0, 5);

  return ideas.map((idea) => {
    const evidenceNote =
      researchEvidence.length > 0
        ? ` Market signal: ${researchEvidence.slice(0, 2).join(' | ')}`
        : ' Market signal: pending stronger external corroboration — treat as provisional.';

    const citations =
      idea.evidenceRefs?.length > 0
        ? ` Citations: ${idea.evidenceRefs.slice(0, 3).join(', ')}.`
        : '';

    const base =
      idea.draftStatement ||
      idea.finalStatement ||
      `${idea.title} — ${idea.painSummary}`;

    const tarpitPrefix = idea.isTarpit
      ? '[TARPIT / HIGH RISK] Keep for learning but do not advance without overriding evidence. '
      : '';

    const flagNote =
      (idea.flags || []).length > 0
        ? ` Flags: ${(idea.flags || []).map((f) => f.code).join(', ')}.`
        : '';

    const finalStatement = `${tarpitPrefix}${base}.${evidenceNote}${citations}${flagNote}`.replace(
      /\.\./g,
      '.',
    );

    return {
      ...idea,
      maturity: 'final' as const,
      finalStatement,
      tags: Array.from(new Set([...(idea.tags || []), 'final'])),
    };
  });
}

export function countFinalIdeas(ideas: ProblemIdea[]): number {
  return ideas.filter((idea) => idea.maturity === 'final').length;
}

export function countNonTarpitFinalIdeas(ideas: ProblemIdea[]): number {
  return ideas.filter((idea) => idea.maturity === 'final' && !idea.isTarpit).length;
}
