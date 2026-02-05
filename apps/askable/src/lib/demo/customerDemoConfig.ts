import type { AgentConfig } from '@/app/demo/[slug]/getAgentConfig';

export interface CustomerDemoConfig {
  title: string;
  heroCopy: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
}

/**
 * Derive a simple customer demo configuration from the agent config.
 * This keeps the mapping logic explicit and unit-testable.
 */
export function getDemoConfigForCustomer(agentConfig: AgentConfig | null): CustomerDemoConfig | null {
  if (!agentConfig) {
    return null;
  }

  const businessName =
    agentConfig.business_info?.business_name || agentConfig.agent_persona?.agent_name || 'Askable';

  const title = `${businessName} Voice Demo`;

  const heroCopy =
    agentConfig.business_info?.value_proposition ||
    agentConfig.business_info?.description ||
    `Talk to a voice AI assistant for ${businessName} and experience how Askable can answer questions, guide customers, and generate qualified leads.`;

  const primaryCtaLabel = 'Start Voice Demo';
  const primaryCtaHref = `/demo/${agentConfig.slug}`;

  return {
    title,
    heroCopy,
    primaryCtaLabel,
    primaryCtaHref,
  };
}

