/**
 * Unit tests for AS-WS-2-9: POST /api/create-agent with type presales.
 * Validates preSalesConfig (outcomes, workflows) is required and persisted.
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

vi.mock('@/lib/prompts/build-from-config', () => ({
  buildSystemPromptFromConfig: vi.fn(() => 'Generated system prompt from builder'),
}));

describe('POST /api/create-agent presales (AS-WS-2-9)', () => {
  const baseBody = {
    name: 'PreSales Agent',
    tenantId: 'tenant-1',
    userId: 'user-1',
    type: 'presales',
    configuration: {
      role: 'sales',
      industry: 'bfsi',
      preSalesConfig: {
        outcomes: ['schedule_call', 'transfer_to_agent'],
        workflows: [
          { name: 'Discovery', type: 'questions', questions: ['What is your timeline?'], guidelines: 'Ask naturally.' },
        ],
      },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockFindUnique.mockResolvedValue(null);
    mockCreate.mockResolvedValue({
      id: 'presales-agent-1',
      name: baseBody.name,
      tenantId: baseBody.tenantId,
      userId: baseBody.userId,
      type: 'presales',
      status: 'draft',
      configuration: {},
      knowledgeSourceIds: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  it('accepts type presales and persists preSalesConfig with outcomes and workflows', async () => {
    const req = new NextRequest('http://localhost/api/create-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(baseBody),
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    expect(mockCreate).toHaveBeenCalledTimes(1);
    const createArg = mockCreate.mock.calls[0][0];
    expect(createArg.data.type).toBe('presales');
    const config = createArg.data.configuration as Record<string, unknown>;
    expect(config.collectDataEnabled).toBe(true);
    expect(config.dataCollection).toBe(true);
    const preSales = config.preSalesConfig as Record<string, unknown>;
    expect(preSales).toBeDefined();
    expect(preSales.outcomes).toEqual(['schedule_call', 'transfer_to_agent']);
    expect(Array.isArray(preSales.workflows)).toBe(true);
    expect((preSales.workflows as unknown[]).length).toBe(1);
  });

  it('rejects presales without preSalesConfig.outcomes', async () => {
    const req = new NextRequest('http://localhost/api/create-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'PreSales',
        tenantId: 't',
        userId: 'u',
        type: 'presales',
        configuration: { role: 'sales', preSalesConfig: { workflows: [] } },
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toMatch(/outcomes/);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('rejects presales with empty outcomes array', async () => {
    const req = new NextRequest('http://localhost/api/create-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'PreSales',
        tenantId: 't',
        userId: 'u',
        type: 'presales',
        configuration: { role: 'sales', preSalesConfig: { outcomes: [] } },
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(mockCreate).not.toHaveBeenCalled();
  });
});
