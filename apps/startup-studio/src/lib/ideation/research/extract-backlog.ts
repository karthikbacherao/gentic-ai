import { problemIdeaSchema, type ProblemIdea } from '@/lib/ideation/artifacts/backlog-schema';
import type { ResearchReport } from '@/lib/ideation/research/types';

function newId(): string {
  return `idea_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

/** Deterministic extract from markdown bullet/numbered opportunities (no LLM required). */
export function extractIdeasFromReport(report: ResearchReport): ProblemIdea[] {
  const lines = report.markdown.split('\n');
  const ideas: ProblemIdea[] = [];
  const titleRe = /^\s*(?:\d+\.|[-*])\s+\*\*(.+?)\*\*\s*[—:-]\s*(.+)\s*$/;
  const titleOnlyRe = /^\s*(?:\d+\.|[-*])\s+\*\*(.+?)\*\*\s*$/;

  for (const line of lines) {
    const match = line.match(titleRe) || line.match(titleOnlyRe);
    if (!match) continue;
    const title = match[1].trim();
    const painSummary = (match[2] || title).trim();
    const parsed = problemIdeaSchema.safeParse({
      id: newId(),
      title,
      painSummary,
      sources: ['agent_synthesis'],
      evidenceRefs: report.citations.map((c) => c.url).filter(Boolean) as string[],
      tags: ['research'],
      maturity: 'research_enriched',
      flags: [],
    });
    if (parsed.success) ideas.push(parsed.data);
  }

  if (ideas.length === 0) {
    ideas.push(
      problemIdeaSchema.parse({
        id: newId(),
        title: 'Research-derived workflow friction (review report)',
        painSummary:
          'Automated extract could not parse structured opportunities; review the research report and add freeform or field ideas.',
        sources: ['agent_synthesis'],
        evidenceRefs: report.citations.map((c) => c.url).filter(Boolean) as string[],
        tags: ['needs_review'],
        maturity: 'research_enriched',
        flags: [],
      }),
    );
  }

  return ideas.slice(0, 15);
}

export function mergeIdeas(existing: ProblemIdea[], incoming: ProblemIdea[]): ProblemIdea[] {
  const byTitle = new Map<string, ProblemIdea>();
  for (const idea of existing) {
    byTitle.set(idea.title.trim().toLowerCase(), idea);
  }
  for (const idea of incoming) {
    const key = idea.title.trim().toLowerCase();
    if (!byTitle.has(key)) byTitle.set(key, idea);
  }
  return [...byTitle.values()];
}
