/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module user-section/user-section.test
 *
 * Unit tests for Askable User Section builders and sizing helpers.
 */

import { describe, expect, it } from 'vitest';
import {
  buildAgentKnowledge,
  buildLongTermContext,
  buildShortTermContext,
  buildTenantSection,
  buildUserSection,
  estimateTokens,
  transformShortTermContext,
} from './index';

describe('user-section builders', () => {
  it('buildTenantSection includes business context and measures tokens', () => {
    const result = buildTenantSection(
      {
        tenantId: 't1',
        agentId: 'a1',
        agentConfig: {
          businessContext: 'Acme Corp sells widgets.',
          languageInstructions: 'Speak in English.',
        },
      },
      800,
    );

    expect(result.text).toContain('[TENANT_SECTION]');
    expect(result.text).toContain('Acme Corp');
    expect(result.estimatedTokens).toBeGreaterThan(0);
    expect(result.sectionId).toBe('tenant_section');
  });

  it('buildLongTermContext caps conversation summaries at five entries in output', () => {
    const summaries = Array.from({ length: 7 }, (_, i) => ({
      conversationId: `c${i}`,
      summary: `Summary ${i}`,
    }));

    const result = buildLongTermContext(
      {
        userId: 'u1',
        tenantId: 't1',
        userSummary: 'Premium customer',
        stableFacts: [{ id: 'f1', text: 'Prefers email', importance: 'high' }],
        conversationSummaries: summaries,
      },
      1200,
    );

    expect(result.text).toContain('Premium customer');
    expect(result.text).toContain('Prefers email');
    expect(result.text).toContain('Summary 0');
    expect(result.text).not.toContain('Summary 6');
  });

  it('transformShortTermContext structures workflow next actions', () => {
    const result = transformShortTermContext(
      {
        sessionId: 's1',
        workflowState: {
          workflowName: 'Lead follow-up',
          instanceId: 'wf-1',
          status: 'running',
          currentStep: 'Collect budget',
          pendingActions: ['Ask timeline', 'Offer demo'],
          lastUpdatedAt: '2026-06-07T10:00:00Z',
        },
        sessionNotes: [],
      },
      1200,
    );

    expect(result.text).toContain('What the agent should do next');
    expect(result.text).toContain('Ask timeline');
    expect(result.text).toContain('Collect budget');
  });

  it('buildAgentKnowledge groups regions by category', () => {
    const result = buildAgentKnowledge(
      {
        tenantId: 't1',
        agentId: 'a1',
        regions: [
          { regionId: 'r1', title: 'Widget Pro', category: 'products', content: 'Our flagship widget.' },
          { regionId: 'r2', title: 'About us', category: 'business', content: 'Founded in 2010.' },
        ],
      },
      2000,
    );

    expect(result.text).toContain('About the business');
    expect(result.text).toContain('Products');
    expect(result.text.indexOf('About the business')).toBeLessThan(result.text.indexOf('Products'));
  });

  it('buildUserSection warns on overflow without trimming', () => {
    const longText = 'x'.repeat(20_000);
    const warnings: Array<Record<string, unknown>> = [];

    const result = buildUserSection(
      {
        tenant: {
          tenantId: 't1',
          agentId: 'a1',
          agentConfig: { businessContext: longText },
        },
        realtime: { now: new Date('2026-06-07T12:00:00Z') },
        context: {
          longTerm: {
            userId: 'u1',
            tenantId: 't1',
            conversationSummaries: [],
            stableFacts: [],
          },
          shortTerm: { sessionId: 's1', sessionNotes: [] },
          agentKnowledge: { tenantId: 't1', agentId: 'a1', regions: [] },
        },
      },
      {
        warnLogger: (_event, payload) => warnings.push(payload),
      },
    );

    expect(result.text).toContain(longText);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(warnings.some((w) => w.sectionId === 'tenant_section' || w.sectionId === 'user_section')).toBe(true);
  });

  it('estimateTokens uses chars/4 heuristic', () => {
    expect(estimateTokens('abcd')).toBe(1);
    expect(estimateTokens('abcdefgh')).toBe(2);
  });
});
