/**
 * Integration: POST /api/create-agent persists handoff fields (AS-W-2-6-C).
 */

import { describe, it, expect, afterAll } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as createAgentPOST } from '@/app/api/create-agent/route';
import { getAgentConfigBySiteId } from '@/lib/db/agentConfig';
import { getTestPrisma, TEST_TENANT_IDS } from '@/test-utils/setup-integration-tests';

describe('Handoff create-agent integration (AS-W-2-6-C)', () => {
  const testPrisma = getTestPrisma();
  const agentId = `test-handoff-create-${Date.now()}`;
  const tenantId = TEST_TENANT_IDS.KNOWLEDGE;
  const userId = 'test-user-handoff-create';

  afterAll(async () => {
    await testPrisma.askbAgent.deleteMany({ where: { id: agentId } });
  });

  it(
    'persists enableHandoff via create-agent and getAgentConfigBySiteId reads it',
    async () => {
      const body = {
        id: agentId,
        name: 'Handoff Create Agent',
        tenantId,
        userId,
        type: 'support',
        status: 'active',
        configuration: {
          systemPrompt: 'Support with handoff.',
          enableHandoff: true,
          handoffConfig: {
            telephonyProvider: 'twilio',
            handoffPhoneNumbers: ['+918197991999'],
            qualificationConfig: { guidelines: 'Escalate when frustrated.' },
          },
        },
      };

      const createReq = new NextRequest('http://localhost/api/create-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const createRes = await createAgentPOST(createReq);
      expect(createRes.status).toBe(201);
      const created = await createRes.json();
      expect(created.data.configuration.enableHandoff).toBe(true);
      expect(created.data.configuration.handoffConfig.telephonyProvider).toBe('twilio');
      expect(created.data.configuration.handoffConfig.handoffPhoneNumbers).toEqual(['+918197991999']);

      const resolved = await getAgentConfigBySiteId(agentId);
      expect(resolved?.enableHandoff).toBe(true);
      expect(resolved?.handoffConfig?.handoffPhoneNumbers?.[0]).toBe('+918197991999');
    },
    30_000,
  );
});
