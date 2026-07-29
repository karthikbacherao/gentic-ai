/**
 * Unit tests: POST /api/create-agent persists enableHandoff + handoffConfig (AS-W-2-6-C).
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

vi.mock('@/lib/integrations/admin-session', () => ({
  resolveAdminSession: vi.fn(() => Promise.resolve(null)),
}));

describe('POST /api/create-agent handoff (AS-W-2-6-C)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFindUnique.mockResolvedValue(null);
    mockCreate.mockResolvedValue({
      id: 'handoff-agent-1',
      name: 'Support Handoff',
      tenantId: 'tenant-1',
      userId: 'user-1',
      type: 'support',
      status: 'draft',
      configuration: {},
      knowledgeSourceIds: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  it('persists enableHandoff and handoffConfig with twilio default', async () => {
    const req = new NextRequest('http://localhost/api/create-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Support Handoff',
        tenantId: 'tenant-1',
        userId: 'user-1',
        type: 'support',
        configuration: {
          systemPrompt: 'You are a support agent.',
          enableHandoff: true,
          handoffConfig: {
            handoffPhoneNumbers: ['8197991999'],
            qualificationConfig: {
              guidelines: 'Hand off when frustrated.',
              questions: ['What do you need?'],
            },
          },
        },
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const createArg = mockCreate.mock.calls[0][0];
    const config = createArg.data.configuration as Record<string, unknown>;
    expect(config.enableHandoff).toBe(true);
    const handoff = config.handoffConfig as Record<string, unknown>;
    expect(handoff.telephonyProvider).toBe('twilio');
    expect(handoff.handoffPhoneNumbers).toEqual(['+918197991999']);
    expect((handoff.qualificationConfig as { guidelines: string }).guidelines).toMatch(/frustrated/);
  });

  it('maps agentUx.handoffEnabled to enableHandoff', async () => {
    const req = new NextRequest('http://localhost/api/create-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'UX Handoff',
        tenantId: 'tenant-1',
        userId: 'user-1',
        type: 'support',
        configuration: {
          systemPrompt: 'Support.',
          agentUx: {
            handoffEnabled: true,
            handoffPhoneNumbers: ['+918197991999'],
          },
        },
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const config = mockCreate.mock.calls[0][0].data.configuration as Record<string, unknown>;
    expect(config.enableHandoff).toBe(true);
    expect((config.handoffConfig as { handoffPhoneNumbers: string[] }).handoffPhoneNumbers[0]).toBe(
      '+918197991999',
    );
  });

  it('mirrors PreSales transferConfig into top-level enableHandoff', async () => {
    const req = new NextRequest('http://localhost/api/create-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'PreSales Transfer',
        tenantId: 'tenant-1',
        userId: 'user-1',
        type: 'presales',
        configuration: {
          role: 'sales',
          preSalesConfig: {
            outcomes: ['transfer_to_agent'],
            transferConfig: {
              handoffPhoneNumbers: ['+919876543210'],
            },
          },
        },
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const config = mockCreate.mock.calls[0][0].data.configuration as Record<string, unknown>;
    expect(config.enableHandoff).toBe(true);
    expect((config.handoffConfig as { handoffPhoneNumbers: string[] }).handoffPhoneNumbers).toEqual([
      '+919876543210',
    ]);
  });
});
