import { problemIdeaSchema, type ProblemIdea } from '@/lib/ideation/artifacts/backlog-schema';
import type { ResearchReport } from '@/lib/ideation/research/types';

function newId(): string {
  return `idea_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

function collectTextParts(parts: unknown): string {
  if (!Array.isArray(parts)) return '';
  return parts
    .map((part) => {
      if (!part || typeof part !== 'object') return '';
      const p = part as Record<string, unknown>;
      if (typeof p.text === 'string') return p.text;
      if (typeof p.content === 'string') return p.content;
      return '';
    })
    .filter(Boolean)
    .join('\n');
}

/**
 * Gemini Deep Research occasionally persisted the full interaction JSON instead of
 * `output_text`. Unwrap that envelope so idea extraction sees markdown.
 */
export function normalizeReportMarkdown(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (!(trimmed.startsWith('{') || trimmed.startsWith('['))) return trimmed;

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    if (typeof parsed.output_text === 'string' && parsed.output_text.trim()) {
      return parsed.output_text;
    }
    if (typeof parsed.output === 'string' && parsed.output.trim()) {
      return parsed.output;
    }
    if (typeof parsed.markdown === 'string' && parsed.markdown.trim()) {
      return parsed.markdown;
    }
    if (Array.isArray(parsed.steps)) {
      const modelOutputs = (parsed.steps as Array<Record<string, unknown>>)
        .filter((step) => String(step.type || '').toLowerCase().includes('model_output'))
        .map((step) => collectTextParts(step.content))
        .filter((text) => text.trim().length > 0);
      if (modelOutputs.length) return modelOutputs[modelOutputs.length - 1];
    }
  } catch {
    // Not JSON — fall through.
  }
  return trimmed;
}

function pushIdea(
  ideas: ProblemIdea[],
  input: {
    title: string;
    painSummary: string;
    evidenceRefs: string[];
    sourceNotes?: string;
  },
): void {
  const title = input.title.trim();
  const painSummary = (input.painSummary || title).trim();
  if (!title) return;
  if (ideas.some((idea) => idea.title.trim().toLowerCase() === title.toLowerCase())) return;

  const parsed = problemIdeaSchema.safeParse({
    id: newId(),
    title,
    painSummary,
    sources: ['agent_synthesis'],
    evidenceRefs: input.evidenceRefs,
    sourceNotes: input.sourceNotes,
    tags: ['research'],
    maturity: 'research_enriched',
    flags: [],
  });
  if (parsed.success) ideas.push(parsed.data);
}

function extractFromOpportunitySections(markdown: string, evidenceRefs: string[]): ProblemIdea[] {
  const ideas: ProblemIdea[] = [];
  const sectionRe =
    /^###\s+Opportunity\s+\d+\s*:\s*(.+?)\s*$/gim;
  const matches = [...markdown.matchAll(sectionRe)];
  if (!matches.length) return ideas;

  for (let i = 0; i < matches.length; i += 1) {
    const match = matches[i];
    const headingTitle = (match[1] || '').trim();
    const start = (match.index || 0) + match[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index || markdown.length : markdown.length;
    const body = markdown.slice(start, end);

    const titleFromTable = body.match(/\|\s*\*\*Title\*\*\s*\|\s*(.+?)\s*\|/i)?.[1]?.trim();
    const painFromTable = body
      .match(/\|\s*\*\*Pain Summary\*\*\s*\|\s*(.+?)\s*\|/i)?.[1]
      ?.trim();
    const whoFeelsIt = body.match(/\|\s*\*\*Who Feels It\*\*\s*\|\s*(.+?)\s*\|/i)?.[1]?.trim();
    const sourceUrlsRaw = body.match(/\|\s*\*\*Source URLs\*\*\s*\|\s*(.+?)\s*\|/i)?.[1]?.trim();
    const localUrls = (sourceUrlsRaw?.match(/https?:\/\/[^\s)|,]+/g) || []).map((url) =>
      url.replace(/,$/, ''),
    );

    const proseFallback = body
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('|') && !line.startsWith('#') && !line.startsWith('-'))
      .slice(0, 2)
      .join(' ')
      .replace(/\s+/g, ' ')
      .slice(0, 420);

    pushIdea(ideas, {
      title: titleFromTable || headingTitle,
      painSummary: painFromTable || proseFallback || headingTitle,
      evidenceRefs: [...new Set([...localUrls, ...evidenceRefs])].slice(0, 12),
      sourceNotes: whoFeelsIt ? `Who feels it: ${whoFeelsIt}` : undefined,
    });
  }

  return ideas;
}

function extractFromBoldBullets(markdown: string, evidenceRefs: string[]): ProblemIdea[] {
  const ideas: ProblemIdea[] = [];
  const titleRe = /^\s*(?:\d+\.|[-*])\s+\*\*(.+?)\*\*\s*[—:-]\s*(.+)\s*$/;
  const titleOnlyRe = /^\s*(?:\d+\.|[-*])\s+\*\*(.+?)\*\*\s*$/;

  for (const line of markdown.split('\n')) {
    const match = line.match(titleRe) || line.match(titleOnlyRe);
    if (!match) continue;
    pushIdea(ideas, {
      title: match[1].trim(),
      painSummary: (match[2] || match[1]).trim(),
      evidenceRefs,
    });
  }
  return ideas;
}

function extractFromTitleTableRows(markdown: string, evidenceRefs: string[]): ProblemIdea[] {
  const ideas: ProblemIdea[] = [];
  const rows = [...markdown.matchAll(/\|\s*\*\*Title\*\*\s*\|\s*(.+?)\s*\|/gi)];
  for (const row of rows) {
    const title = (row[1] || '').trim();
    if (!title) continue;
    const after = markdown.slice((row.index || 0) + row[0].length, (row.index || 0) + row[0].length + 1200);
    const pain = after.match(/\|\s*\*\*Pain Summary\*\*\s*\|\s*(.+?)\s*\|/i)?.[1]?.trim();
    pushIdea(ideas, {
      title,
      painSummary: pain || title,
      evidenceRefs,
    });
  }
  return ideas;
}

/** Deterministic extract from markdown opportunities (no LLM required). */
export function extractIdeasFromReport(report: ResearchReport): ProblemIdea[] {
  const markdown = normalizeReportMarkdown(report.markdown || '');
  const evidenceRefs = (report.citations || [])
    .map((c) => c.url)
    .filter((url): url is string => Boolean(url))
    .map((url) => url.replace(/,$/, ''));

  const ideas = [
    ...extractFromOpportunitySections(markdown, evidenceRefs),
    ...extractFromBoldBullets(markdown, evidenceRefs),
    ...extractFromTitleTableRows(markdown, evidenceRefs),
  ].filter((idea, index, all) => {
    const key = idea.title.trim().toLowerCase();
    return all.findIndex((candidate) => candidate.title.trim().toLowerCase() === key) === index;
  });

  if (ideas.length === 0) {
    ideas.push(
      problemIdeaSchema.parse({
        id: newId(),
        title: 'Research-derived workflow friction (review report)',
        painSummary:
          'Automated extract could not parse structured opportunities; review the research report and add freeform or field ideas.',
        sources: ['agent_synthesis'],
        evidenceRefs,
        tags: ['needs_review'],
        maturity: 'research_enriched',
        flags: [],
      }),
    );
  }

  return ideas.slice(0, 15);
}

function isExtractFallbackIdea(idea: ProblemIdea): boolean {
  return (
    idea.tags.includes('needs_review') &&
    /could not parse structured opportunities/i.test(idea.painSummary)
  );
}

export function isResearchExtractIdea(idea: ProblemIdea): boolean {
  return (
    idea.sources.includes('agent_synthesis') ||
    idea.tags.includes('research') ||
    idea.tags.includes('llm_extract') ||
    isExtractFallbackIdea(idea)
  );
}

export function mergeIdeas(
  existing: ProblemIdea[],
  incoming: ProblemIdea[],
  options?: { replaceResearch?: boolean },
): ProblemIdea[] {
  const hasRealIncoming = incoming.some((idea) => !isExtractFallbackIdea(idea));
  const byTitle = new Map<string, ProblemIdea>();
  for (const idea of existing) {
    if (hasRealIncoming && isExtractFallbackIdea(idea)) continue;
    if (options?.replaceResearch && hasRealIncoming && isResearchExtractIdea(idea)) continue;
    byTitle.set(idea.title.trim().toLowerCase(), idea);
  }
  for (const idea of incoming) {
    if (hasRealIncoming && isExtractFallbackIdea(idea)) continue;
    const key = idea.title.trim().toLowerCase();
    if (!byTitle.has(key) || options?.replaceResearch) byTitle.set(key, idea);
  }
  return [...byTitle.values()];
}
