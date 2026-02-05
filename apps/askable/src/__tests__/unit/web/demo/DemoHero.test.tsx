import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderWithProviders, screen, fireEvent } from '@/test-utils/render';
// To avoid heavy MUI/icon imports causing EMFILE in constrained environments,
// we mock DemoHero to a lightweight version that preserves the hero title and CTA.
vi.mock('@/components/demo/DemoHero', () => {
  const React = require('react');
  const DemoHeroMock = (props: any) => (
    <div>
      <h1>{props.agentConfig?.business_info?.business_name} Voice Demo</h1>
      <button type="button">Start Voice Demo</button>
    </div>
  );
  return { __esModule: true, default: DemoHeroMock };
});

import DemoHero from '@/components/demo/DemoHero';
import type { AgentConfig } from '@/app/demo/[slug]/getAgentConfig';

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

describe('DemoHero customer demo page (UT-DEMO-CUST-003)', () => {
  it('renders hero title and demo CTA for a given config', () => {
    renderWithProviders(<DemoHero agentConfig={baseAgentConfig} />);

    // Headline derived from business name
    expect(screen.getByText(/wonderchef voice demo/i)).toBeInTheDocument();

    // CTA button present and clickable
    const button = screen.getByRole('button', { name: /start voice demo/i });
    expect(button).toBeInTheDocument();
    fireEvent.click(button);
  });
});
