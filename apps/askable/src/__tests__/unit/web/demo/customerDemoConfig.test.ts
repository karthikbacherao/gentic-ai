import { describe, it, expect } from 'vitest';
import { getDemoConfigForCustomer } from '@/lib/demo/customerDemoConfig';
import type { AgentConfig } from '@/app/demo/[slug]/getAgentConfig';

// UT-DEMO-CUST-001/002: config loader behaviour for customer demos.

const baseAgentConfig: AgentConfig = {
  agent_persona: {
    agent_name: 'Askable Agent',
    persona: '',
    role: '',
    voice_tone: '',
  },
  business_info: {
    business_name: 'Wonderchef',
    description: 'Premium cookware and kitchen appliances',
    value_proposition: 'Cook smarter with Wonderchef and Askable Voice AI.',
  },
  product_categories: {},
  popular_categories: [],
  agentPrompt: 'test',
  slug: 'wonderchef',
  screenshot_url: '/wonderchef.png',
  original_url: 'https://wonderchef.com',
  timestamp: new Date().toISOString(),
};

describe('getDemoConfigForCustomer (UT-DEMO-CUST-001/002)', () => {
  it('returns expected title, hero copy, and CTA for known config (UT-DEMO-CUST-001)', () => {
    const config = getDemoConfigForCustomer(baseAgentConfig);
    expect(config).not.toBeNull();
    expect(config!.title).toContain('Wonderchef Voice Demo');
    expect(config!.heroCopy).toContain('Cook smarter with Wonderchef');
    expect(config!.primaryCtaLabel).toBe('Start Voice Demo');
    expect(config!.primaryCtaHref).toBe('/demo/wonderchef');
  });

  it('returns null when agent config is null (UT-DEMO-CUST-002)', () => {
    const config = getDemoConfigForCustomer(null);
    expect(config).toBeNull();
  });
});

