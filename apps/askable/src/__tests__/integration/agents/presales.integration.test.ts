/**
 * Integration tests for AS-WS-2-9: PreSales agent flows.
 *
 * Tests:
 * - Create agent with type presales and full config (POST /api/create-agent)
 * - Get agent by id (GET /api/agents/[agentId]) — preSalesConfig and type returned
 * - Get leads for agent (GET /api/agents/[agentId]/leads) — response shape
 *
 * Uses real Prisma (test DB). Leads API uses real Redis when available;
 * otherwise completed/live may be empty.
 */

import { describe, it, expect, afterAll } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as createAgentPOST } from '@/app/api/create-agent/route';
import { GET as getAgentGET } from '@/app/api/agents/[agentId]/route';
import { GET as getLeadsGET } from '@/app/api/agents/[agentId]/leads/route';
import { getTestPrisma, TEST_TENANT_IDS } from '@/test-utils/setup-integration-tests';

describe('PreSales Agent Integration Tests (AS-WS-2-9)', () => {
  const testPrisma = getTestPrisma();
  const agentId = `test-presales-${Date.now()}`;
  const tenantId = TEST_TENANT_IDS.KNOWLEDGE;
  const userId = 'test-user-presales';

  afterAll(async () => {
    await testPrisma.askbAgent.deleteMany({ where: { id: agentId } });
  });

  it('creates presales agent, GET agent returns preSalesConfig, GET leads returns shape', async () => {
    const body = {
      id: agentId,
      name: 'PreSales Test Agent',
      tenantId,
      userId,
      type: 'presales',
      status: 'draft',
      configuration: {
        role: 'sales',
        industry: 'bfsi',
        preSalesConfig: {
          outcomes: ['schedule_call', 'transfer_to_agent'],
          workflows: [
            {
              name: 'Discovery',
              type: 'questions' as const,
              questions: ['What is your timeline?', 'What is your budget range?'],
              guidelines: 'Ask naturally.',
            },
          ],
          transferConfig: {
            handoffPhoneNumbers: ['+919876543210'],
            qualificationConfig: { guidelines: 'Summarize before transfer.', questions: ['Key interest?'], minAnswers: 1 },
          },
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
    expect(createData.data.type).toBe('presales');
    const createdConfig = createData.data.configuration as Record<string, unknown>;
    expect(createdConfig.collectDataEnabled).toBe(true);
    expect(createdConfig.preSalesConfig).toBeDefined();
    const preSales = createdConfig.preSalesConfig as Record<string, unknown>;
    expect(preSales.outcomes).toEqual(['schedule_call', 'transfer_to_agent']);
    expect(Array.isArray(preSales.workflows)).toBe(true);
    expect(createdConfig.summaryEmailRecipients).toBe('sales@example.com');

    const getAgentReq = new NextRequest(`http://localhost/api/agents/${agentId}`);
    const getAgentRes = await getAgentGET(getAgentReq, { params: Promise.resolve({ agentId }) });
    expect(getAgentRes.status).toBe(200);
    const agentData = await getAgentRes.json();
    expect(agentData.data.id).toBe(agentId);
    expect(agentData.data.name).toBe('PreSales Test Agent');
    expect(agentData.data.type).toBe('presales');
    const agentConfig = agentData.data.configuration as Record<string, unknown>;
    expect(agentConfig.preSalesConfig).toBeDefined();
    const agentPreSales = agentConfig.preSalesConfig as Record<string, unknown>;
    expect(Array.isArray(agentPreSales.outcomes)).toBe(true);
    expect((agentPreSales.outcomes as string[]).includes('transfer_to_agent')).toBe(true);

    const getLeadsReq = new NextRequest(`http://localhost/api/agents/${agentId}/leads`);
    const getLeadsRes = await getLeadsGET(getLeadsReq, { params: Promise.resolve({ agentId }) });
    expect(getLeadsRes.status).toBe(200);
    const leadsData = await getLeadsRes.json();
    expect(leadsData.data).toBeDefined();
    expect(Array.isArray(leadsData.data.completed)).toBe(true);
    expect(Array.isArray(leadsData.data.live)).toBe(true);
  });
});
