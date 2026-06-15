/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockSession = {
  userId: 'user-1',
  tenantId: 'tenant-1',
  email: 'ops@example.com',
};

const findUnique = vi.fn();
const update = vi.fn();
const invalidateModelCache = vi.fn();

vi.mock('@/lib/integrations/admin-session', () => ({
  resolveAdminSession: vi.fn(() => Promise.resolve(mockSession)),
}));

vi.mock('@/lib/admin/tenant-registry', () => ({
  assertUserMayAccessTenant: vi.fn(() => Promise.resolve()),
  isAskableTenantId: vi.fn(() => true),
}));

vi.mock('@repo/database', () => ({
  default: {
    askbAgent: {
      findUnique,
      update,
    },
  },
}));

vi.mock('@repo/prisma-extension-redis', () => ({
  invalidateModelCache,
}));

describe('PATCH /api/askable/admin/agents/[agentId]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findUnique.mockResolvedValue({
      id: 'agent-1',
      tenantId: 'tenant-1',
      userId: 'user-1',
      configuration: { configurationVersion: 2, role: 'sales' },
    });
    update.mockImplementation(({ data }) =>
      Promise.resolve({
        id: 'agent-1',
        name: data.name ?? 'Agent',
        type: 'support',
        status: data.status ?? 'active',
        configuration: data.configuration,
        knowledgeSourceIds: [],
        updatedAt: new Date(),
      }),
    );
  });

  it('bumps configurationVersion and sets actorUserId on configuration patch', async () => {
    const { PATCH } = await import('@/app/api/askable/admin/agents/[agentId]/route');

    const req = new NextRequest('http://localhost/api/askable/admin/agents/agent-1', {
      method: 'PATCH',
      body: JSON.stringify({
        configuration: { brandName: 'Acme' },
      }),
    });

    const res = await PATCH(req, { params: Promise.resolve({ agentId: 'agent-1' }) });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.agent.configuration.configurationVersion).toBe(3);
    expect(json.agent.configuration.actorUserId).toBe('user-1');
    expect(json.agent.configuration.brandName).toBe('Acme');
    expect(invalidateModelCache).toHaveBeenCalledWith('askbAgent');
  });
});
