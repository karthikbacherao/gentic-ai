/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAgentConfigBySiteId: vi.fn(),
  fetchTenantSectionInput: vi.fn(),
  fetchMemSessionContext: vi.fn(),
  fetchAgentKnowledgeInput: vi.fn(),
  buildUserSection: vi.fn(),
}));

vi.mock('@/lib/db/agentConfig', () => ({
  getAgentConfigBySiteId: mocks.getAgentConfigBySiteId,
}));

vi.mock('@/lib/user-section/fetch-tenant-section', () => ({
  fetchTenantSectionInput: mocks.fetchTenantSectionInput,
}));

vi.mock('@/lib/user-section/mem-session-client', () => ({
  fetchMemSessionContext: mocks.fetchMemSessionContext,
}));

vi.mock('@/lib/user-section/fetch-agent-knowledge', () => ({
  fetchAgentKnowledgeInput: mocks.fetchAgentKnowledgeInput,
}));

vi.mock('@repo/lib/gentic/user-section', () => ({
  buildUserSection: mocks.buildUserSection,
}));

import { buildAgentSessionUserSection } from '@/lib/user-section/build-agent-session-user-section';

describe('buildAgentSessionUserSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAgentConfigBySiteId.mockResolvedValue({
      tenantId: 'tenant-1',
      userId: 'owner-1',
      knowledgeGraphTenantId: 'kg-tenant-1',
      knowledgeGraphUserId: 'kg-user-1',
      knowledgeCollectionId: 'col-1',
      systemPrompt: 'ignored',
    });
    mocks.fetchTenantSectionInput.mockResolvedValue({
      tenantId: 'tenant-1',
      agentId: 'agent-1',
      agentConfig: { businessContext: 'Acme widgets' },
    });
    mocks.fetchMemSessionContext.mockResolvedValue({
      longTerm: {
        userSummary: 'Returning visitor',
        conversationSummaries: [{ conversationId: 'c1', summary: 'Asked about pricing' }],
        stableFacts: [{ key: 'plan', value: 'pro' }],
      },
      shortTerm: { sessionNotes: ['Interested in demo'] },
      planJson: { nodeCounts: { profile: 1 } },
    });
    mocks.fetchAgentKnowledgeInput.mockResolvedValue({
      tenantId: 'kg-tenant-1',
      agentId: 'agent-1',
      regions: [{ regionId: 'r1', title: 'Catalog', content: 'Widget overview' }],
    });
    mocks.buildUserSection.mockReturnValue({
      text: '[USER_SECTION]\nassembled',
      blocks: [],
      estimatedTokens: 42,
      budgetTokens: 4000,
      warnings: [],
      metadata: { blocks: [], totalEstimatedTokens: 42, warningCount: 0, durationMs: 1 },
    });
  });

  it('returns null when agent config is missing', async () => {
    mocks.getAgentConfigBySiteId.mockResolvedValue(null);
    const result = await buildAgentSessionUserSection({
      siteId: 'missing',
      sessionId: 'sess-1',
      userId: 'fp-1',
    });
    expect(result).toBeNull();
    expect(mocks.fetchTenantSectionInput).not.toHaveBeenCalled();
  });

  it('returns null when tenant section cannot be resolved', async () => {
    mocks.fetchTenantSectionInput.mockResolvedValue(null);
    const result = await buildAgentSessionUserSection({
      siteId: 'site-1',
      sessionId: 'sess-1',
      userId: 'fp-1',
    });
    expect(result).toBeNull();
  });

  it('fetches mem and KG in parallel and assembles user section', async () => {
    const result = await buildAgentSessionUserSection({
      siteId: 'site-1',
      sessionId: 'sess-1',
      userId: 'fp-visitor',
      promptContext: { industry: 'e_commerce' },
    });

    expect(result?.text).toContain('assembled');
    expect(mocks.fetchMemSessionContext).toHaveBeenCalledWith({
      tenantId: 'tenant-1',
      userId: 'fp-visitor',
      sessionId: 'sess-1',
      agentId: 'agent-1',
      maxTokens: 1200,
    });
    expect(mocks.fetchAgentKnowledgeInput).toHaveBeenCalledWith({
      tenantId: 'kg-tenant-1',
      agentId: 'agent-1',
      userId: 'kg-user-1',
      knowledgeCollectionId: 'col-1',
    });
    expect(mocks.buildUserSection).toHaveBeenCalledWith(
      expect.objectContaining({
        tenant: expect.objectContaining({ agentId: 'agent-1' }),
        context: expect.objectContaining({
          longTerm: expect.objectContaining({
            userSummary: 'Returning visitor',
            conversationSummaries: expect.arrayContaining([
              expect.objectContaining({ conversationId: 'c1' }),
            ]),
          }),
          agentKnowledge: expect.objectContaining({
            regions: expect.arrayContaining([expect.objectContaining({ regionId: 'r1' })]),
          }),
        }),
      }),
      expect.objectContaining({
        logContext: {
          tenantId: 'tenant-1',
          agentId: 'agent-1',
          sessionId: 'sess-1',
          userId: 'fp-visitor',
        },
      }),
    );
  });
});
