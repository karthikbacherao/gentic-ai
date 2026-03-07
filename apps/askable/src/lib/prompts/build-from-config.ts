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
