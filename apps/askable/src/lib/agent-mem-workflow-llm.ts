/**
 * Gemini completions for **`POST /api/agent-mem/workflow-llm`** (AgentMem async
 * workflow **`processor: 'llm'`** triggers). Used by agent-runtime / agent-mem
 * via **`AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL`**.
 */

import { GoogleGenAI } from '@google/genai';

import type { AgentToolDeclaration } from '@repo/lib/gentic/registry';
import type { WmIntegrationToolContextPayload } from '@repo/lib/gentic/mem';

import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('agent-mem-workflow-llm');

export type WorkflowLlmInboundBody = {
  tenantId: string;
  traceId?: string;
  purpose: 'distillation' | 'derivation' | 'wm_step';
  modelId?: string;
  systemPrompt?: string;
  userPrompt: string;
  temperature?: number;
  maxOutputChars?: number;
  tools?: AgentToolDeclaration[];
  toolContext?: WmIntegrationToolContextPayload;
};

function resolveGeminiApiKey(): string | null {

  const k =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim();
  return k || null;

}


function resolveGeminiModel(requested?: string): string {

  const fallback = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const raw = requested?.trim();
  if (!raw) {
    return fallback;
  }

  if (/^[a-zA-Z0-9._-]{1,128}$/.test(raw)) {
    return raw;
  }

  return fallback;

}


function extractOutputText(result: unknown): string {
  const r = result as {
    text?: string;
    outputText?: string;
    candidates?: Array<{
      finishReason?: string;
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  if (typeof r?.text === 'string' && r.text.trim()) {
    return r.text.trim();
  }

  if (typeof r?.outputText === 'string' && r.outputText.trim()) {
    return r.outputText.trim();
  }

  const parts = r?.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    const txt = parts
      .map((p) => (typeof p?.text === 'string' ? p.text : ''))
      .filter(Boolean)
      .join('\n')
      .trim();
    if (txt) {
      return txt;
    }
  }

  return '';
}

/**
 * Runs Gemini for workflow triggers; derivation summaries are limited to two
 * paragraphs plus optional action items.
 *
 * @param input - Payload from **`workflow-llm-provider`** (`@repo/lib`).
 * @returns Generated text (may be capped by **`maxOutputChars`**).
 */
export async function completeAgentMemWorkflowLlm(
  input: WorkflowLlmInboundBody,
): Promise<string> {

  if (
    input.tools &&
    input.tools.length > 0 &&
    input.toolContext &&
    input.purpose === `wm_step`
  ) {
    const { completeAgentMemWorkflowLlmWithTools } = await import(
      `@/lib/agent-mem-workflow-llm-tools`
    );
    return completeAgentMemWorkflowLlmWithTools(
      input,
      input.tools,
      input.toolContext,
    );
  }

  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      'Set GOOGLE_GENERATIVE_AI_API_KEY or GEMINI_API_KEY for workflow LLM',
    );
  }

  const model = resolveGeminiModel(input.modelId);
  const cap = Math.min(Math.max(200, input.maxOutputChars ?? 1200), 8000);

  const formatRules =
    input.purpose === 'derivation'
      ? [
          'Formatting (strict):',
          '- Write at most TWO paragraphs of narrative (separated by one blank line).',
          '- If there are follow-ups, tasks, or commitments, add AFTER those paragraphs,',
          '  one blank line, then a line "Action items:" followed by bullet lines using "- ".',
          '- If there are no action items, omit the Action items section entirely.',
          '- No title, no preamble like "Here is the summary".',
        ].join('\n')
      : input.purpose === 'wm_step'
        ? [
            'Formatting:',
            '- Complete the workflow step task directly.',
            '- Return only the step output (no meta commentary about being an AI).',
            '- Use markdown or plain text as appropriate for the task.',
          ].join('\n')
        : [
            'Formatting:',
            '- Be concise and memory-ready; obey any structure implied by the prompt.',
            '- Prefer short lines or bullets when extracting facts.',
          ].join('\n');

  const composed = [
    input.systemPrompt?.trim(),
    formatRules,
    '---',
    input.userPrompt.trim(),
  ]
    .filter(Boolean)
    .join('\n\n');

  const temperature =
    typeof input.temperature === 'number' &&
    Number.isFinite(input.temperature)
      ? Math.min(2, Math.max(0, input.temperature))
      : input.purpose === 'wm_step'
        ? 0.3
        : input.purpose === 'derivation'
          ? 0.35
          : 0.4;

  logger.debug('workflow_llm.request', {
    tenantId: input.tenantId,
    traceId: input.traceId,
    purpose: input.purpose,
    model,
    temperature,
    cap,
  });

  const genAI = new GoogleGenAI({ apiKey });
  /** ~2 chars/token prose; keep headroom so Gemini is not cut off before char cap. */
  const maxOutTok = Math.min(4096, Math.max(512, Math.ceil(cap / 2)));

  const result = await genAI.models.generateContent({
    model,
    contents: composed,
    config: { temperature, maxOutputTokens: maxOutTok },
  });

  let text = extractOutputText(result);
  if (!text) {
    const fr = (result as { candidates?: Array<{ finishReason?: string }> })?.candidates?.[0]
      ?.finishReason;
    logger.warn('workflow_llm.empty_output', {
      tenantId: input.tenantId,
      traceId: input.traceId,
      purpose: input.purpose,
      model,
      finishReason: fr,
    });
  }
  if (text.length > cap) {
    text = `${text.slice(0, cap - 1).trim()}…`;
  }

  return text;

}
