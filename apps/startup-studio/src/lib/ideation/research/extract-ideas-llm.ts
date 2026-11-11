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
  opportunities: z.array(extractedOpportunitySchema).max(15),
});

export type ExtractedIdeasJson = z.infer<typeof extractedIdeasJsonSchema>;

export type ExtractIdeasResult = {
  ideas: ProblemIdea[];
  method: 'llm' | 'deterministic';
  model: string | null;
  rawJson?: ExtractedIdeasJson;
  error?: string;
};

const EXTRACT_PROMPT = `
You extract candidate B2B workflow problem opportunities from a research report.

Return ONLY valid JSON (no markdown fences, no commentary) with this exact shape:
{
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

/** Map validated LLM JSON → ProblemIdea backlog rows. */
export function ideasFromExtractedJson(
  json: ExtractedIdeasJson,
  evidenceRefs: string[] = [],
): ProblemIdea[] {
  const ideas: ProblemIdea[] = [];
  for (const row of json.opportunities) {
    const localUrls = (row.sourceUrls || [])
      .map((url) => url.trim().replace(/,$/, ''))
      .filter((url) => /^https?:\/\//i.test(url));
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
 * LLM-first idea extraction → JSON → ProblemIdea[].
 * Falls back to deterministic markdown parsers when Gemini is unavailable or fails.
 */
export async function extractIdeasFromReportWithModel(
  report: ResearchReport,
  options?: { client?: GoogleGenAI; forceDeterministic?: boolean },
): Promise<ExtractIdeasResult> {
  const markdown = normalizeReportMarkdown(report.markdown || '');
  const evidenceRefs = (report.citations || [])
    .map((c) => c.url)
    .filter((url): url is string => Boolean(url))
    .map((url) => url.replace(/,$/, ''));

  if (options?.forceDeterministic || !canUseGemini() || !markdown.trim()) {
    return {
      ideas: extractIdeasFromReport({ ...report, markdown }),
      method: 'deterministic',
      model: null,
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
        error: 'Empty LLM extract response',
      };
    }

    const json = parseExtractedIdeasJson(raw);
    const ideas = ideasFromExtractedJson(json, evidenceRefs);
    if (!ideas.length) {
      return {
        ideas: extractIdeasFromReport({ ...report, markdown }),
        method: 'deterministic',
        model,
        rawJson: json,
        error: 'LLM returned zero valid opportunities',
      };
    }

    return { ideas, method: 'llm', model, rawJson: json };
  } catch (error) {
    return {
      ideas: extractIdeasFromReport({ ...report, markdown }),
      method: 'deterministic',
      model,
      error: error instanceof Error ? error.message : 'LLM extract failed',
    };
  }
}
