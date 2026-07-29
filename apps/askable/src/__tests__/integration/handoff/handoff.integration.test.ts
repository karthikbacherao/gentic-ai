/**
 * Integration tests for AS-W-2-6-C handoff:
 * - Persist/resolve enableHandoff via AskbAgent + getAgentConfigBySiteId
 * - GET /api/exotel/handoff-config uses agent + Redis session outcome
 *
 * Run with: npm run test:integration -- src/__tests__/integration/handoff/
 */

import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as handoffConfigGET } from '@/app/api/exotel/handoff-config/route';
import { getAgentConfigBySiteId } from '@/lib/db/agentConfig';
import { storeSession } from '@/lib/websocket/session-storage';
import redis from '@/lib/redis';
import { getTestPrisma, TEST_TENANT_IDS } from '@/test-utils/setup-integration-tests';
import type { SessionInfo } from '@/lib/websocket/protocols/types';

const SESSION_KEY = (id: string) => `askable:ws:session:${id}`;

describe('Handoff integration (AS-W-2-6-C)', () => {
  const testPrisma = getTestPrisma();
  const agentId = `test-handoff-${Date.now()}`;
  const sessionId = `session_handoff_${Date.now()}`;
  const declineSessionId = `${sessionId}-decline`;
  const tenantId = TEST_TENANT_IDS.KNOWLEDGE;
  const userId = 'test-user-handoff';

  const handoffConfiguration = {
    systemPrompt: 'You are a support agent with human handoff.',
    enableHandoff: true,
    handoffConfig: {
      telephonyProvider: 'twilio' as const,
      handoffPhoneNumbers: ['+918197991999'],
      qualificationConfig: {
        guidelines: 'Hand off when the user asks for a human or is frustrated.',
        questions: ['What do you need help with?'],
        minAnswers: 0,
      },
    },
  };

  beforeAll(async () => {
    await testPrisma.askbAgent.upsert({
      where: { id: agentId },
      create: {
        id: agentId,
        name: 'Handoff Integration Agent',
        tenantId,
        userId,
        type: 'support',
        status: 'active',
        configuration: handoffConfiguration,
      },
      update: {
        status: 'active',
        configuration: handoffConfiguration,
      },
    });
  }, 30_000);

  afterAll(async () => {
    await redis.del(SESSION_KEY(sessionId)).catch(() => undefined);
    await redis.del(SESSION_KEY(declineSessionId)).catch(() => undefined);
    await testPrisma.askbAgent.deleteMany({ where: { id: agentId } });
  });

  it(
    'resolves handoff, returns Connect JSON + exoML whisper, and empty numbers on decline',
    async () => {
      const resolved = await getAgentConfigBySiteId(agentId);
      expect(resolved).not.toBeNull();
      expect(resolved!.enableHandoff).toBe(true);
      expect(resolved!.handoffConfig?.handoffPhoneNumbers?.[0]).toBe('+918197991999');
      expect(resolved!.handoffConfig?.telephonyProvider).toBe('twilio');

      await storeSession(sessionId, {
        sessionId,
        siteId: agentId,
        fingerprint: 'fp-handoff-test',
        systemPrompt: 'test',
        apiKey: 'test-key',
        model: 'models/test',
        language: 'en',
        enableHandoff: true,
        handoffConfig: {
          handoffPhoneNumbers: ['+918197991999'],
          telephonyProvider: 'twilio',
        },
        handoffData: {
          outcome: 'handoff',
          handoffSummary: 'Integration test transfer',
          qualifyingResults: { need: 'human' },
        },
      } as SessionInfo);

      const handoffReq = new NextRequest(
        `http://localhost/api/exotel/handoff-config?siteId=${encodeURIComponent(agentId)}&sessionId=${encodeURIComponent(sessionId)}&format=json`,
      );
      const handoffRes = await handoffConfigGET(handoffReq);
      expect(handoffRes.status).toBe(200);
      const handoffJson = await handoffRes.json();
      expect(handoffJson.destination.numbers).toEqual(['+918197991999']);
      expect(handoffJson.start_call_playback.value).toContain('Integration test transfer');
      expect(handoffJson.start_call_playback.value).toContain('need: human');

      const exoReq = new NextRequest(
        `http://localhost/api/exotel/handoff-config?siteId=${encodeURIComponent(agentId)}&sessionId=${encodeURIComponent(sessionId)}&format=exoml`,
      );
      const exoRes = await handoffConfigGET(exoReq);
      expect(exoRes.status).toBe(200);
      const exoXml = await exoRes.text();
      expect(exoXml).toContain('plain_whisper=');
      expect(exoXml).toContain('+918197991999');

      await storeSession(declineSessionId, {
        sessionId: declineSessionId,
        siteId: agentId,
        fingerprint: 'fp-decline',
        systemPrompt: 'test',
        apiKey: 'test-key',
        model: 'models/test',
        language: 'en',
        enableHandoff: true,
        handoffData: { outcome: 'no_handoff' },
      } as SessionInfo);

      const declineReq = new NextRequest(
        `http://localhost/api/exotel/handoff-config?siteId=${encodeURIComponent(agentId)}&sessionId=${encodeURIComponent(declineSessionId)}&format=json`,
      );
      const declineRes = await handoffConfigGET(declineReq);
      expect(declineRes.status).toBe(200);
      const declineJson = await declineRes.json();
      expect(declineJson.destination.numbers).toEqual([]);
    },
    45_000,
  );
});
