/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';
import {
  mapAgentConfigToTenantSectionInput,
  resolveBusinessContextFromConfiguration,
} from '@/lib/user-section/fetch-tenant-section';
import type { AgentConfig } from '@/lib/db/agentConfig';

const baseAgentConfig: AgentConfig = {
  languageCode: 'en-US',
  allowedDomains: [],
  tenantId: 'tenant-a',
  userId: 'user-a',
  serverVadEnabled: false,
  serverNREnabled: false,
  collectDataEnabled: false,
  enableEcommerce: false,
  enableHandoff: false,
  systemPrompt: '[SYSTEM_PRINCIPLES]\n\nBuilt hierarchical prompt from resolver.',
};

describe('resolveBusinessContextFromConfiguration', () => {
  it('prefers businessContext over legacy systemPrompt', () => {
    const result = resolveBusinessContextFromConfiguration({
      businessContext: 'Acme Corp sells widgets.',
      systemPrompt: '[SYSTEM_PRINCIPLES]\nShould not use this.',
    });

    expect(result).toContain('Acme Corp sells widgets.');
    expect(result).not.toContain('[SYSTEM_PRINCIPLES]');
  });

  it('falls back to legacy systemPrompt from raw configuration', () => {
    const result = resolveBusinessContextFromConfiguration({
      systemPrompt: 'You are Askable, a voice AI assistant for businesses.',
    });

    expect(result).toContain('You are Askable');
    expect(result).toContain('Askable deployment');
  });

  it('returns undefined when no tenant business fields are set', () => {
    expect(resolveBusinessContextFromConfiguration({ valueSettings: ['north_indian'] })).toBeUndefined();
  });
});

describe('mapAgentConfigToTenantSectionInput', () => {
  it('does not map resolved systemPrompt into businessContext', () => {
    const input = mapAgentConfigToTenantSectionInput('agent-1', baseAgentConfig, {
      valueSettings: ['north_indian'],
    });

    expect(input.agentConfig.businessContext).toBeUndefined();
  });

  it('maps raw configuration businessContext into tenant section input', () => {
    const input = mapAgentConfigToTenantSectionInput('agent-1', baseAgentConfig, {
      businessContext: 'Brand: Urban Living Realty. We sell homes in Bangalore.',
      valueSettings: ['north_indian'],
      role: 'customer_support',
    });

    expect(input.agentConfig.businessContext).toContain('Urban Living Realty');
    expect(input.agentConfig.businessContext).not.toContain('[GUARDRAILS]');
  });
});
