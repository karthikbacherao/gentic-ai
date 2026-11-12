import { createUserContent, type GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { problemIdeaSchema, type ProblemIdea } from '@/lib/ideation/artifacts/backlog-schema';
import { canUseGemini, createGoogleGenAIClient } from '@/lib/founder-fit/parse/google-genai-client';
import { resolveExtractModel } from '@/lib/founder-fit/parse/gemini-quick-extract';
import {
  extractIdeasFromReport,
  normalizeReportMarkdown,
} from '@/lib/ideation/research/extract-backlog';
import type { ResearchReport } from '@/lib/ideation/research/types';

/** Keep prompt payload bounded; Deep Research reports can be 50k+ chars. */
const MAX_REPORT_CHARS = 80_000;

const extractedCitationSchema = z.object({
  title: z.string().max(300).optional().nullable(),
  institution: z.string().max(200).optional().nullable(),
  url: z.string().max(500),
  note: z.string().max(400).optional().nullable(),
});

const extractedOpportunitySchema = z.object({
  title: z.string().min(1).max(200),
  painSummary: z.string().min(1).max(800),
  whoFeelsIt: z.string().max(300).optional().nullable(),
  evidenceQuotes: z.array(z.string().max(500)).max(5).optional().default([]),
  sourceUrls: z.array(z.string().max(500)).max(8).optional().default([]),
  estimatedFrequency: z.string().max(200).optional().nullable(),
  budgetSignals: z.string().max(300).optional().nullable(),
});

export const extractedIdeasJsonSchema = z.object({
  /** Authoritative citation list from the extract step (preferred over markdown regex). */
  citations: z.array(extractedCitationSchema).max(40).optional().default([]),
  opportunities: z.array(extractedOpportunitySchema).max(15),
});

export type ExtractedIdeasJson = z.infer<typeof extractedIdeasJsonSchema>;
export type ExtractedCitation = z.infer<typeof extractedCitationSchema>;

export type StructuredResearchCitation = {
  title?: string;
  url?: string;
  note?: string;
  institution?: string;
  /** True when the URL was returned by the extract model (not markdown regex scrape). */
  fromExtract: boolean;
};

export type ExtractIdeasResult = {
  ideas: ProblemIdea[];
  method: 'llm' | 'deterministic';
  model: string | null;
  rawJson?: ExtractedIdeasJson;
  /** Structured citations for reportCitations persistence. */
  citations: StructuredResearchCitation[];
  error?: string;
};

const EXTRACT_PROMPT = `
You extract candidate B2B workflow problem opportunities AND a structured citation list from a research report.

Return ONLY valid JSON (no markdown fences, no commentary) with this exact shape:
{
  "citations": [
    {
      "title": "report or page title",
      "institution": "publisher / site name",
      "url": "https://...",
      "note": "optional short note"
    }
  ],
  "opportunities": [
    {
      "title": "short opportunity title",
      "painSummary": "1-3 sentences describing the painful workflow",
      "whoFeelsIt": "persona / role string or empty string",
      "evidenceQuotes": ["optional short quote"],
      "sourceUrls": ["https://..."],
      "estimatedFrequency": "optional cadence string",
      "budgetSignals": "optional ACV / spend signal"
    }
  ]
}

Rules:
- Extract 5–15 distinct opportunities when present; otherwise as many as the report supports.
- Prefer concrete workflow problems over market commentary or insights sections.
- Use only evidence present in the report. Do not invent URLs, companies, or ACV numbers.
- "citations" must list sources that appear in the report (with real URLs from the report text). Prefer the report's citation section when present.
- Every opportunity sourceUrls entry should also appear in citations when possible.
- If a field is unknown, use "" or [].
- Titles must be specific (not "Opportunity 1").
- painSummary must stand alone without needing the report.
`.trim();

function resolveIdeationExtractModel(): string {
  return (
    process.env.LAUNCHOS_IDEATION_EXTRACT_MODEL?.trim() ||
    resolveExtractModel()
  );
}

export function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function truncateReport(markdown: string): string {
  if (markdown.length <= MAX_REPORT_CHARS) return markdown;
  return `${markdown.slice(0, MAX_REPORT_CHARS)}\n\n[truncated]`;
}

function newId(): string {
  return `idea_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

function normalizeHttpUrl(url: string): string | null {
  const cleaned = url.trim().replace(/[),.;]+$/g, '');
  if (!/^https?:\/\//i.test(cleaned)) return null;
  return cleaned;
}

/** Prefer extract JSON citations; fall back to provisional report citations. */
export function citationsFromExtractJson(
  json: ExtractedIdeasJson,
  provisional: Array<{ title?: string; url?: string; note?: string }> = [],
): StructuredResearchCitation[] {
  const fromExtract: StructuredResearchCitation[] = [];
  for (const row of json.citations || []) {
    const url = normalizeHttpUrl(row.url);
    if (!url) continue;
    fromExtract.push({
      url,
      title: row.title?.trim() || undefined,
      institution: row.institution?.trim() || undefined,
      note: row.note?.trim() || undefined,
      fromExtract: true,
    });
  }
  for (const row of json.opportunities || []) {
    for (const raw of row.sourceUrls || []) {
      const url = normalizeHttpUrl(raw);
      if (!url) continue;
      if (fromExtract.some((c) => c.url === url)) continue;
      fromExtract.push({ url, fromExtract: true });
    }
  }

  if (fromExtract.length) return fromExtract.slice(0, 40);

  return provisional
    .map((c) => {
      const url = c.url ? normalizeHttpUrl(c.url) : null;
      if (!url) return null;
      return {
        url,
        title: c.title,
        note: c.note,
        fromExtract: false,
      } satisfies StructuredResearchCitation;
    })
    .filter((c): c is StructuredResearchCitation => Boolean(c))
    .slice(0, 40);
}

/** Map validated LLM JSON → ProblemIdea backlog rows. */
export function ideasFromExtractedJson(
  json: ExtractedIdeasJson,
  evidenceRefs: string[] = [],
): ProblemIdea[] {
  const ideas: ProblemIdea[] = [];
  for (const row of json.opportunities) {
    const localUrls = (row.sourceUrls || [])
      .map((url) => normalizeHttpUrl(url))
      .filter((url): url is string => Boolean(url));
    const notes = [
      row.whoFeelsIt?.trim() ? `Who feels it: ${row.whoFeelsIt.trim()}` : '',
      row.estimatedFrequency?.trim() ? `Frequency: ${row.estimatedFrequency.trim()}` : '',
      row.budgetSignals?.trim() ? `Budget: ${row.budgetSignals.trim()}` : '',
      ...(row.evidenceQuotes || []).map((quote) => quote.trim()).filter(Boolean).slice(0, 2),
    ]
      .filter(Boolean)
      .join('\n');

    const parsed = problemIdeaSchema.safeParse({
      id: newId(),
      title: row.title.trim(),
      painSummary: row.painSummary.trim(),
      sources: ['agent_synthesis'],
      evidenceRefs: [...new Set([...localUrls, ...evidenceRefs])].slice(0, 12),
      sourceNotes: notes || undefined,
      tags: ['research', 'llm_extract'],
      maturity: 'research_enriched',
      flags: [],
    });
    if (!parsed.success) continue;
    if (ideas.some((idea) => idea.title.toLowerCase() === parsed.data.title.toLowerCase())) continue;
    ideas.push(parsed.data);
  }
  return ideas.slice(0, 15);
}

export function parseExtractedIdeasJson(raw: string): ExtractedIdeasJson {
  const parsedJson = JSON.parse(stripJsonFence(raw)) as unknown;
  return extractedIdeasJsonSchema.parse(parsedJson);
}

/**
 * LLM-first idea extraction → structured JSON (opportunities + citations) → ProblemIdea[].
 * Falls back to deterministic markdown parsers when Gemini is unavailable or fails.
 */
export async function extractIdeasFromReportWithModel(
  report: ResearchReport,
  options?: { client?: GoogleGenAI; forceDeterministic?: boolean },
): Promise<ExtractIdeasResult> {
  const markdown = normalizeReportMarkdown(report.markdown || '');
  const provisionalCitations = (report.citations || []).map((c) => ({
    title: c.title,
    url: c.url,
    note: c.note,
  }));

  if (options?.forceDeterministic || !canUseGemini() || !markdown.trim()) {
    const ideas = extractIdeasFromReport({ ...report, markdown });
    return {
      ideas,
      method: 'deterministic',
      model: null,
      citations: citationsFromExtractJson(
        { citations: [], opportunities: [] },
        provisionalCitations,
      ),
      error: !markdown.trim() ? 'Empty report' : !canUseGemini() ? 'Gemini unavailable' : undefined,
    };
  }

  const model = resolveIdeationExtractModel();

  try {
    const ai = options?.client ?? createGoogleGenAIClient();
    const response = await ai.models.generateContent({
      model,
      contents: createUserContent([
        EXTRACT_PROMPT,
        `\n\n--- RESEARCH REPORT ---\n${truncateReport(markdown)}`,
      ]),
      config: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    });

    const raw = response.text?.trim();
    if (!raw) {
      return {
        ideas: extractIdeasFromReport({ ...report, markdown }),
        method: 'deterministic',
        model,
        citations: citationsFromExtractJson(
          { citations: [], opportunities: [] },
          provisionalCitations,
        ),
        error: 'Empty LLM extract response',
      };
    }

    const json = parseExtractedIdeasJson(raw);
    const citations = citationsFromExtractJson(json, provisionalCitations);
    const evidenceRefs = citations.map((c) => c.url).filter((url): url is string => Boolean(url));
    const ideas = ideasFromExtractedJson(json, evidenceRefs);
    if (!ideas.length) {
      return {
        ideas: extractIdeasFromReport({ ...report, markdown }),
        method: 'deterministic',
        model,
        rawJson: json,
        citations,
        error: 'LLM returned zero valid opportunities',
      };
    }

    return { ideas, method: 'llm', model, rawJson: json, citations };
  } catch (error) {
    return {
      ideas: extractIdeasFromReport({ ...report, markdown }),
      method: 'deterministic',
      model,
      citations: citationsFromExtractJson(
        { citations: [], opportunities: [] },
        provisionalCitations,
      ),
      error: error instanceof Error ? error.message : 'LLM extract failed',
    };
  }
}
