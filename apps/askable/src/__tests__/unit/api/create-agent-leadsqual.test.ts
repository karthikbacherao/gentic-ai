/**
 * Unit tests for AS-WS-2-8: POST /api/create-agent with type leads-qual.
 * Validates request validation and that leadsQualConfig/leadsQualCrmConfig are persisted.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/create-agent/route';

const mockFindUnique = vi.fn();
const mockCreate = vi.fn();

vi.mock('@repo/database', () => ({
  default: {
    askbAgent: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      create: (...args: unknown[]) => mockCreate(...args),
    },
  },
}));

vi.mock('@repo/prisma-extension-redis', () => ({
  invalidateModelCache: vi.fn(() => Promise.resolve()),
}));

// buildSystemPromptFromConfig is used when prompt builder fields present; return a stub
vi.mock('@/lib/prompts/build-from-config', () => ({
  buildSystemPromptFromConfig: vi.fn(() => 'Generated system prompt from builder'),
}));

describe('POST /api/create-agent leads-qual (AS-WS-2-8)', () => {
  const baseBody = {
    name: 'LeadsQual Agent',
    tenantId: 'tenant-1',
    userId: 'user-1',
    type: 'leads-qual',
    configuration: {
      systemPrompt: 'You are a lead qualification assistant.',
      leadsQualConfig: {
        qualifyingQuestions: ['What is your company size?', 'What is your timeline?'],
        minAnswers: 2,
        guidelines: 'Qualify when both answers indicate enterprise intent.',
      },
      leadsQualCrmConfig: {
        enabled: true,
        pushLeadUrl: 'https://crm.example.com/lead',
        updateStatusUrl: 'https://crm.example.com/status',
        mqlStatusValue: 'MQL',
      },
      summaryEmailRecipients: 'sales@example.com',
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockFindUnique.mockResolvedValue(null); // no existing agent with same id
    mockCreate.mockResolvedValue({
      id: 'leads-qual-agent-1',
      name: baseBody.name,
      tenantId: baseBody.tenantId,
      userId: baseBody.userId,
      type: 'leads-qual',
      status: 'draft',
      configuration: {},
      knowledgeSourceIds: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  it('accepts type leads-qual and persists leadsQualConfig and leadsQualCrmConfig', async () => {
    const req = new NextRequest('http://localhost/api/create-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(baseBody),
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    expect(mockCreate).toHaveBeenCalledTimes(1);
    const createArg = mockCreate.mock.calls[0][0];
    expect(createArg.data.type).toBe('leads-qual');
    const config = createArg.data.configuration as Record<string, unknown>;
    expect(config.collectDataEnabled).toBe(true);
    expect(config.dataCollection).toBe(true);
    expect(config.leadsQualConfig).toEqual({
      qualifyingQuestions: baseBody.configuration.leadsQualConfig.qualifyingQuestions,
      minAnswers: 2,
      guidelines: baseBody.configuration.leadsQualConfig.guidelines,
    });
    expect(config.leadsQualCrmConfig).toEqual({
      enabled: true,
      pushLeadUrl: 'https://crm.example.com/lead',
      updateStatusUrl: 'https://crm.example.com/status',
      mqlStatusValue: 'MQL',
    });
    expect(config.summaryEmailRecipients).toBe('sales@example.com');
  });

  it('accepts type leads (alias) and sets collectDataEnabled', async () => {
    const req = new NextRequest('http://localhost/api/create-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...baseBody,
        type: 'leads',
        configuration: {
          ...baseBody.configuration,
          leadsQualConfig: { qualifyingQuestions: ['Email?'] },
        },
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const config = mockCreate.mock.calls[0][0].data.configuration as Record<string, unknown>;
    expect(config.collectDataEnabled).toBe(true);
  });

  it('rejects invalid type', async () => {
    const req = new NextRequest('http://localhost/api/create-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...baseBody,
        type: 'invalid-type',
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toMatch(/type.*one of/);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('normalizes leadsQualCrmConfig (trims strings, ignores invalid)', async () => {
    const req = new NextRequest('http://localhost/api/create-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...baseBody,
        configuration: {
          ...baseBody.configuration,
          leadsQualCrmConfig: {
            enabled: true,
            pushLeadUrl: '  https://crm.example.com  ',
            mqlStatusValue: ' MQL ',
          },
        },
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const config = mockCreate.mock.calls[0][0].data.configuration as Record<string, unknown>;
    const crm = config.leadsQualCrmConfig as Record<string, unknown>;
    expect(crm.pushLeadUrl).toBe('https://crm.example.com');
    expect(crm.mqlStatusValue).toBe('MQL');
  });
});
