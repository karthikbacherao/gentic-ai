/**
 * Integration tests for AS-WS-2-8: LeadsQual agent flows.
 *
 * Tests:
 * - Create agent with type leads-qual and full config (POST /api/create-agent)
 * - Get agent by id (GET /api/agents/[agentId])
 * - Get leads for agent (GET /api/agents/[agentId]/leads) — response shape
 *
 * Uses real Prisma (test DB). Leads API uses real Redis when available;
 * otherwise completed/live may be empty.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as createAgentPOST } from '@/app/api/create-agent/route';
import { GET as getAgentGET } from '@/app/api/agents/[agentId]/route';
import { GET as getLeadsGET } from '@/app/api/agents/[agentId]/leads/route';
import { getTestPrisma, TEST_TENANT_IDS } from '@/test-utils/setup-integration-tests';

describe('LeadsQual Agent Integration Tests (AS-WS-2-8)', () => {
  const testPrisma = getTestPrisma();
  const agentId = `test-leadsqual-${Date.now()}`;
  const tenantId = TEST_TENANT_IDS.KNOWLEDGE;
  const userId = 'test-user-leadsqual';

  beforeAll(async () => {
    // Ensure test user exists (create-agent does not require it, but tenant may be used elsewhere)
    await testPrisma.user.upsert({
      where: { id: userId },
      create: { id: userId, email: `test-leadsqual-${Date.now()}@example.com`, name: 'LeadsQual Test', isActive: true },
      update: {},
    }).catch(() => {});
  });

  afterAll(async () => {
    await testPrisma.askbAgent.deleteMany({ where: { id: agentId } });
  });

  it('creates leads-qual agent, GET agent returns it, GET leads returns completed and live shape', async () => {
    const body = {
      id: agentId,
      name: 'LeadsQual Test Agent',
      tenantId,
      userId,
      type: 'leads-qual',
      status: 'draft',
      configuration: {
        systemPrompt: 'You qualify leads for the sales team.',
        leadsQualConfig: {
          qualifyingQuestions: ['What is your budget?', 'When do you need the solution?'],
          minAnswers: 2,
          guidelines: 'Mark as MQL when both answers are positive.',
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

    const createReq = new NextRequest('http://localhost/api/create-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const createRes = await createAgentPOST(createReq);
    expect(createRes.status).toBe(201);

    const createData = await createRes.json();
    expect(createData.success).toBe(true);
    expect(createData.data.id).toBe(agentId);
    expect(createData.data.type).toBe('leads-qual');
    const createdConfig = createData.data.configuration as Record<string, unknown>;
    expect(createdConfig.collectDataEnabled).toBe(true);
    expect(createdConfig.leadsQualConfig).toBeDefined();
    expect(createdConfig.leadsQualCrmConfig).toBeDefined();
    expect(createdConfig.summaryEmailRecipients).toBe('sales@example.com');

    const getAgentReq = new NextRequest(`http://localhost/api/agents/${agentId}`);
    const getAgentRes = await getAgentGET(getAgentReq, { params: Promise.resolve({ agentId }) });
    expect(getAgentRes.status).toBe(200);
    const agentData = await getAgentRes.json();
    expect(agentData.data.id).toBe(agentId);
    expect(agentData.data.name).toBe('LeadsQual Test Agent');
    const agentConfig = agentData.data.configuration as Record<string, unknown>;
    expect(Array.isArray((agentConfig.leadsQualConfig as Record<string, unknown>)?.qualifyingQuestions)).toBe(true);

    const getLeadsReq = new NextRequest(`http://localhost/api/agents/${agentId}/leads`);
    const getLeadsRes = await getLeadsGET(getLeadsReq, { params: Promise.resolve({ agentId }) });
    expect(getLeadsRes.status).toBe(200);
    const leadsData = await getLeadsRes.json();
    expect(leadsData.data).toBeDefined();
    expect(Array.isArray(leadsData.data.completed)).toBe(true);
    expect(Array.isArray(leadsData.data.live)).toBe(true);
    if (leadsData.data.completed.length > 0) {
      expect(leadsData.data.completed[0]).toHaveProperty('sessionId');
      expect(leadsData.data.completed[0]._live).toBe(false);
    }
    if (leadsData.data.live.length > 0) {
      expect(leadsData.data.live[0]).toHaveProperty('sessionId');
      expect(leadsData.data.live[0]).toHaveProperty('collectedData');
      expect(leadsData.data.live[0]._live).toBe(true);
    }
  });
});
