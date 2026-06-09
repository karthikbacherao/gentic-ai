/**
 * Build system prompt from agent configuration using the prompt builder (role, industry, category, values).
 * AS-WS-2-8: used by the new create-agent flow when prompt builder fields are provided.
 */

import { buildSystemSection } from '@/prompts/builder';
import type { AgentPromptContext } from '@/prompts/system/types';

export interface PromptBuilderConfig {
  role?: string;
  industry?: string;
  category?: string;
  agentType?: 'website' | 'phone_call';
  valueSettings?: string[];
  persona?: string[];
  complianceEnabled?: boolean;
  enabledComplianceStandards?: string[];
}

/**
 * Parse prompt-builder fields from raw agent configuration JSON.
 */
export function parsePromptBuilderConfig(
  configuration: Record<string, unknown>,
): PromptBuilderConfig {
  return {
    role: typeof configuration.role === 'string' ? configuration.role : undefined,
    industry: typeof configuration.industry === 'string' ? configuration.industry : undefined,
    category: typeof configuration.category === 'string' ? configuration.category : undefined,
    agentType:
      configuration.agentType === 'website' || configuration.agentType === 'phone_call'
        ? configuration.agentType
        : undefined,
    valueSettings: Array.isArray(configuration.valueSettings)
      ? configuration.valueSettings.filter((v): v is string => typeof v === 'string')
      : undefined,
    persona: Array.isArray(configuration.persona)
      ? configuration.persona.filter((p): p is string => typeof p === 'string')
      : undefined,
    complianceEnabled: configuration.complianceEnabled === true,
    enabledComplianceStandards: Array.isArray(configuration.enabledComplianceStandards)
      ? configuration.enabledComplianceStandards.filter((s): s is string => typeof s === 'string')
      : undefined,
  };
}

/** True when configuration has hierarchical prompt-builder fields set. */
export function hasPromptBuilderFields(configuration: Record<string, unknown>): boolean {
  const parsed = parsePromptBuilderConfig(configuration);
  return (
    parsed.role != null ||
    parsed.industry != null ||
    parsed.category != null ||
    (parsed.valueSettings?.length ?? 0) > 0 ||
    parsed.complianceEnabled === true ||
    Array.isArray(configuration.persona) ||
    parsed.agentType != null
  );
}

/**
 * Build AgentPromptContext from agent configuration (e.g. from create-agent form).
 */
export function getAgentPromptContext(config: PromptBuilderConfig): AgentPromptContext {
  return {
    role: config.role,
    industry: config.industry,
    category: config.category,
    agentType: config.agentType,
    valueSettings: config.valueSettings,
    persona: config.persona,
    complianceEnabled: config.complianceEnabled === true,
    enabledComplianceStandards: Array.isArray(config.enabledComplianceStandards)
      ? config.enabledComplianceStandards
      : undefined,
  };
}

/**
 * Build the full system section string from prompt builder config.
 * If systemPromptOverride is provided, it is appended after the built section (for advanced users).
 */
export function buildSystemPromptFromConfig(
  config: PromptBuilderConfig,
  systemPromptOverride?: string
): string {
  const context = getAgentPromptContext(config);
  const built = buildSystemSection(context);
  if (systemPromptOverride && systemPromptOverride.trim()) {
    return built + '\n\n' + systemPromptOverride.trim();
  }
  return built;
}
