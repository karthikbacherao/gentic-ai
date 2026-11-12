import { createGoogleGenAIClient, canUseGemini } from '@/lib/founder-fit/parse/google-genai-client';
import type { ResearchProvider, ResearchReport } from '@/lib/ideation/research/types';

function resolveAgentId(depth: 'standard' | 'deep' = 'standard'): string {
  if (depth === 'deep') {
    return (
      process.env.LAUNCHOS_IDEATION_DEEP_RESEARCH_MAX_AGENT?.trim() ||
      'deep-research-max-preview-04-2026'
    );
  }
  return (
    process.env.LAUNCHOS_IDEATION_DEEP_RESEARCH_AGENT?.trim() ||
    'deep-research-preview-04-2026'
  );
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

/** Prefer final report fields over dumping the whole interaction JSON. */
export function extractTextFromInteraction(interaction: unknown): string {
  if (!interaction || typeof interaction !== 'object') return '';
  const record = interaction as Record<string, unknown>;

  if (typeof record.output_text === 'string' && record.output_text.trim()) {
    return record.output_text;
  }
  if (typeof record.output === 'string' && record.output.trim()) {
    return record.output;
  }
  if (Array.isArray(record.outputs)) {
    const joined = collectTextParts(record.outputs);
    if (joined.trim()) return joined;
  }
  if (typeof record.text === 'string' && record.text.trim()) {
    return record.text;
  }

  if (Array.isArray(record.steps)) {
    const modelOutputs = (record.steps as Array<Record<string, unknown>>)
      .filter((step) => String(step.type || '').toLowerCase().includes('model_output'))
      .map((step) => collectTextParts(step.content))
      .filter((text) => text.trim().length > 0);
    if (modelOutputs.length) {
      return modelOutputs[modelOutputs.length - 1];
    }
  }

  return '';
}

/**
 * Provisional citations only (markdown scrape). Authoritative structured citations
 * come from the post-process extract step (`extractIdeasFromReportWithModel` → `citations`).
 */
function toReport(markdown: string, providerMeta?: Record<string, unknown>): ResearchReport {
  const urlMatches = markdown.match(/https?:\/\/[^\s)\]]+/g) || [];
  return {
    markdown,
    citations: [...new Set(urlMatches)].slice(0, 20).map((url) => ({
      url,
      note: 'provisional_markdown_regex',
    })),
    providerMeta: {
      ...(providerMeta || {}),
      citationsProvisional: true,
    },
  };
}

export function createGeminiDeepResearchProvider(options?: {
  depth?: 'standard' | 'deep';
  collaborativePlanningDefault?: boolean;
}): ResearchProvider {
  const depth = options?.depth || 'standard';
  const agent = resolveAgentId(depth);

  return {
    id: 'gemini_deep_research',
    capabilities() {
      return {
        supportsPlanning: true,
        supportsStreamingThoughts: true,
        supportsFollowUp: true,
        typicalDurationHintSec: 600,
      };
    },
    async startPlan({ brief }) {
      if (!canUseGemini()) throw new Error('Gemini credentials unavailable');
      const client = createGoogleGenAIClient();
      const interaction = await client.interactions.create({
        agent,
        input: brief.prompt,
        background: true,
        agent_config: {
          type: 'deep-research',
          thinking_summaries: 'auto',
          collaborative_planning: true,
          visualization: 'off',
        },
      } as never);
      const id = String((interaction as { id?: string }).id || '');
      if (!id) throw new Error('Deep Research plan interaction missing id');
      return { externalId: id };
    },
    async refinePlan({ externalId, feedback }) {
      const client = createGoogleGenAIClient();
      const interaction = await client.interactions.create({
        agent,
        input: feedback,
        background: true,
        previous_interaction_id: externalId,
        agent_config: {
          type: 'deep-research',
          thinking_summaries: 'auto',
          collaborative_planning: true,
          visualization: 'off',
        },
      } as never);
      const text = extractTextFromInteraction(interaction);
      return { planText: text || 'Plan updated.' };
    },
    async approveAndRun({ externalId, approvalMessage }) {
      const client = createGoogleGenAIClient();
      await client.interactions.create({
        agent,
        input: approvalMessage || 'Approved. Execute the research plan.',
        background: true,
        previous_interaction_id: externalId,
        agent_config: {
          type: 'deep-research',
          thinking_summaries: 'auto',
          collaborative_planning: false,
          visualization: 'off',
        },
      } as never);
    },
    async startRun({ brief }) {
      if (!canUseGemini()) throw new Error('Gemini credentials unavailable');
      const client = createGoogleGenAIClient();
      const interaction = await client.interactions.create({
        agent,
        input: brief.prompt,
        background: true,
        agent_config: {
          type: 'deep-research',
          thinking_summaries: 'auto',
          collaborative_planning: false,
          visualization: 'off',
        },
      } as never);
      const id = String((interaction as { id?: string }).id || '');
      if (!id) throw new Error('Deep Research interaction missing id');
      return { externalId: id };
    },
    async getStatus({ externalId }) {
      const client = createGoogleGenAIClient();
      const interaction = await client.interactions.get(externalId as never);
      const statusRaw = String((interaction as { status?: string }).status || 'in_progress').toLowerCase();
      if (statusRaw.includes('fail')) {
        return {
          status: 'failed',
          error: extractTextFromInteraction(interaction) || 'Deep Research failed',
        };
      }
      if (statusRaw.includes('complete') || statusRaw.includes('succeeded')) {
        const markdown = extractTextFromInteraction(interaction);
        return {
          status: 'completed',
          report: toReport(markdown, { interactionId: externalId, agent }),
          planText: markdown,
        };
      }
      return {
        status: 'in_progress',
        planText: extractTextFromInteraction(interaction) || undefined,
      };
    },
  };
}
