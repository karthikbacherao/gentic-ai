/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * P1-I05 — Multimodal session prompt builder with real agent fixture (integration DB).
 *
 * Uses the same DB/redis patterns as session-creation and exotel integration tests:
 * - global `ensureTestDatabaseReady()` (withDbRetry) from setup-integration-tests
 * - `beforeEach` recreates agent after shared cleanupTestData
 * - Redis/mem env disabled for deterministic prompt sizing
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getTestPrisma, TEST_TENANT_IDS } from '@/test-utils/setup-integration-tests';
import { buildMultimodalSessionSystemPrompt } from '@/lib/user-section/build-multimodal-session-prompt';
import { TOOL_CALL_TEXT_UX_INSTRUCTION } from '@/lib/user-section/build-multimodal-session-prompt';
import { TOOL_CALL_VOICE_UX_INSTRUCTION } from '@/lib/gemini-live/live-audio';

describe('Multimodal session prompt integration (P1-I05)', () => {
  const testPrisma = getTestPrisma();
  const testSiteId = `test-mm-prompt-${Date.now()}`;
  const testFingerprint = `test-mm-fp-${Date.now()}`;
  const sessionId = `session_mm_prompt_${Date.now()}`;

  const savedRedisEnv = {
    ASKABLE_AGENT_MEM_REDIS_URL: process.env.ASKABLE_AGENT_MEM_REDIS_URL,
    REDIS_URL: process.env.REDIS_URL,
  };

  const agentData = {
    id: testSiteId,
    tenantId: TEST_TENANT_IDS.WEBSOCKET,
    userId: 'test-user-mm-prompt',
    name: 'Test Multimodal Prompt Agent',
    type: 'support' as const,
    status: 'active' as const,
    knowledgeSourceIds: [] as string[],
    configuration: {
      systemPrompt: 'You are a helpful multimodal test assistant.',
      languageCode: 'en',
      allowedDomains: ['localhost:3000', '127.0.0.1'],
    },
  };

  async function ensureTestAgent(): Promise<void> {
    const existing = await testPrisma.askbAgent.findUnique({ where: { id: testSiteId } });
    if (!existing) {
      await testPrisma.askbAgent.create({ data: agentData });
    }
  }

  beforeAll(async () => {
    process.env.PRISMA_REDIS_CACHE = 'false';
    delete process.env.ASKABLE_AGENT_MEM_REDIS_URL;
    delete process.env.REDIS_URL;

    await ensureTestAgent();
  });

  beforeEach(async () => {
    process.env.PRISMA_REDIS_CACHE = 'false';
    delete process.env.ASKABLE_AGENT_MEM_REDIS_URL;
    delete process.env.REDIS_URL;

    // Shared afterEach cleanupTestData deletes test-tenant agents; recreate for this file.
    await ensureTestAgent();
  });

  afterAll(async () => {
    await testPrisma.askbAgent.deleteMany({ where: { id: testSiteId } });

    if (savedRedisEnv.ASKABLE_AGENT_MEM_REDIS_URL !== undefined) {
      process.env.ASKABLE_AGENT_MEM_REDIS_URL = savedRedisEnv.ASKABLE_AGENT_MEM_REDIS_URL;
    } else {
      delete process.env.ASKABLE_AGENT_MEM_REDIS_URL;
    }
    if (savedRedisEnv.REDIS_URL !== undefined) {
      process.env.REDIS_URL = savedRedisEnv.REDIS_URL;
    } else {
      delete process.env.REDIS_URL;
    }
  });

  it('P1-I05: builds multimodal prompt with system, user section, and text tool UX', async () => {
    const prompt = await buildMultimodalSessionSystemPrompt({
      siteId: testSiteId,
      sessionId,
      userId: testFingerprint,
      mergeCtx: { siteId: testSiteId, source: 'multimodal_proxy' },
    });

    expect(prompt.length).toBeGreaterThan(500);
    expect(prompt).toContain('[USER_SECTION]');
    expect(prompt).toContain(TOOL_CALL_TEXT_UX_INSTRUCTION);
    expect(prompt).not.toContain(TOOL_CALL_VOICE_UX_INSTRUCTION);

    const systemMarkers = ['[SYSTEM_PRINCIPLES]', '[GUARDRAILS]', '[ROLE]'];
    expect(systemMarkers.some((marker) => prompt.includes(marker))).toBe(true);
  });
});
