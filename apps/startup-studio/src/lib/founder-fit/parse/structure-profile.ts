import { createUserContent, type GoogleGenAI } from '@google/genai';
import { createGoogleGenAIClient } from './google-genai-client';
import { emptyResumeExtract, resumeExtractSchema, type ResumeExtract } from './extract-schema';
import { resolveExtractModel } from './gemini-quick-extract';

const MAX_MARKDOWN_CHARS = 24_000;

const STRUCTURE_PROMPT = `
You extract a founder profile summary from resume markdown.
Return ONLY a JSON object (no markdown fences, no commentary) with this shape:
{
  "domainTenure": "1-2 sentences on domain experience and track record",
  "techStack": "1-2 sentences on technical stack and build velocity",
  "distribution": "1-2 sentences on network / distribution footprint",
  "executionHistory": "concise past ~24 month execution log (ships, launches, deals, revenue)",
  "functionalSuperpowerHint": "full_stack_ai|enterprise_sales|product_ux|domain_ops|null",
  "summary": "optional one-line summary"
}

Rules:
- Use only evidence present in the markdown.
- If a field is unknown, use an empty string (or null for functionalSuperpowerHint).
- Keep each string under 400 characters where possible.
`.trim();

export type StructureProfileResult = {
  extract: ResumeExtract;
  model: string | null;
  applied: boolean;
  error?: string;
};

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function truncateMarkdown(markdown: string): string {
  if (markdown.length <= MAX_MARKDOWN_CHARS) return markdown;
  return `${markdown.slice(0, MAX_MARKDOWN_CHARS)}\n\n[truncated]`;
}

/**
 * Maps resume markdown → structured profile JSON (fail-soft).
 * Never throws; returns empty extract on model/parse failure.
 */
export async function structureProfileFromMarkdown(
  markdown: string,
  client?: GoogleGenAI,
): Promise<StructureProfileResult> {
  const excerpt = truncateMarkdown(markdown);
  if (!excerpt.trim()) {
    return { extract: emptyResumeExtract(), model: null, applied: false, error: 'Empty markdown' };
  }

  const model = resolveExtractModel();

  try {
    const ai = client ?? createGoogleGenAIClient();
    const response = await ai.models.generateContent({
      model,
      contents: createUserContent([
        STRUCTURE_PROMPT,
        `\n\n--- RESUME MARKDOWN ---\n${excerpt}`,
      ]),
    });

    const raw = response.text?.trim();
    if (!raw) {
      return {
        extract: emptyResumeExtract(),
        model,
        applied: false,
        error: 'Empty structure response',
      };
    }

    const parsedJson = JSON.parse(stripJsonFence(raw)) as unknown;
    const parsed = resumeExtractSchema.safeParse(parsedJson);
    if (!parsed.success) {
      return {
        extract: emptyResumeExtract(),
        model,
        applied: false,
        error: 'Structured profile failed zod validation',
      };
    }

    return { extract: parsed.data, model, applied: true };
  } catch (error) {
    return {
      extract: emptyResumeExtract(),
      model,
      applied: false,
      error: error instanceof Error ? error.message : 'Structure step failed',
    };
  }
}
