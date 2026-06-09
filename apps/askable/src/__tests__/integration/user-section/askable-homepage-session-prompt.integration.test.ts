/**
 * askable-homepage session prompt integration — full system prompt + User Section from dev DB.
 *
 * Requires `ASKABLE_HOMEPAGE_PROMPT_INTEGRATION=1` and `DATABASE_URL` (same dev/staging DB
 * that contains the `askable-homepage` agent). Skipped in default CI.
 *
 * Optional env:
 * - `ASKABLE_HOMEPAGE_TEST_USER_ID` — fingerprint or User.id (default: latest widget session)
 * - `ASKABLE_HOMEPAGE_MEM_INTEGRATION=1` — keep Redis env for live AgentMem (default: unset Redis)
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import prisma from '@repo/database';

const SITE_ID = 'askable-homepage';

const run =
  process.env.ASKABLE_HOMEPAGE_PROMPT_INTEGRATION === '1' &&
  Boolean(process.env.DATABASE_URL?.trim());

function fingerprintFromSessionId(sessionId: string | null | undefined): string | null {
  if (!sessionId) return null;
  const parts = sessionId.split('_');
  const tail = parts[parts.length - 1];
  return tail && tail.length >= 4 ? tail : null;
}

interface ResolvedDevUser {
  userId: string;
  sessionId: string;
  source: 'env' | 'widget_analytics' | 'user_table';
}

async function resolveDevTestUser(): Promise<ResolvedDevUser> {
  const fromEnv = process.env.ASKABLE_HOMEPAGE_TEST_USER_ID?.trim();
  if (fromEnv) {
    return {
      userId: fromEnv,
      sessionId: `integration_${randomUUID().replace(/-/g, '').slice(0, 12)}`,
      source: 'env',
    };
  }

  const event = await prisma.askbWidgetAnalyticsEvent.findFirst({
    where: { askbAgentId: SITE_ID, sessionId: { not: null } },
    orderBy: { timestamp: 'desc' },
    select: { sessionId: true },
  });

  const fingerprint = fingerprintFromSessionId(event?.sessionId);
  if (fingerprint && event?.sessionId) {
    return {
      userId: fingerprint,
      sessionId: event.sessionId,
      source: 'widget_analytics',
    };
  }

  const user = await prisma.user.findFirst({
    select: { id: true },
    orderBy: { id: 'desc' },
  });
  if (user?.id) {
    return {
      userId: user.id,
      sessionId: `integration_${Date.now()}_${user.id.slice(0, 8)}`,
      source: 'user_table',
    };
  }

  throw new Error('No dev user id available — set ASKABLE_HOMEPAGE_TEST_USER_ID');
}

describe.skipIf(!run)(`askable-homepage session prompt (integration)`, () => {
  const savedRedisEnv = {
    ASKABLE_AGENT_MEM_REDIS_URL: process.env.ASKABLE_AGENT_MEM_REDIS_URL,
    REDIS_URL: process.env.REDIS_URL,
  };

  let buildVoiceSessionSystemPrompt: typeof import('@/lib/user-section/build-voice-session-prompt').buildVoiceSessionSystemPrompt;
  let buildAgentSessionUserSection: typeof import('@/lib/user-section/build-agent-session-user-section').buildAgentSessionUserSection;
  let fetchAgentPromptContext: typeof import('@/lib/user-section/fetch-agent-prompt-context').fetchAgentPromptContext;

  beforeAll(async () => {
    process.env.PRISMA_REDIS_CACHE = 'false';

    if (process.env.ASKABLE_HOMEPAGE_MEM_INTEGRATION !== '1') {
      delete process.env.ASKABLE_AGENT_MEM_REDIS_URL;
      delete process.env.REDIS_URL;
    }

    const agent = await prisma.askbAgent.findUnique({
      where: { id: SITE_ID },
      select: { id: true, tenantId: true, userId: true, status: true },
    });
    if (!agent || agent.status !== 'active') {
      throw new Error(`Missing or inactive agent "${SITE_ID}" in DATABASE_URL`);
    }
    expect(agent.tenantId).toBe('askable');

    const promptModule = await import('@/lib/user-section/build-voice-session-prompt');
    const userSectionModule = await import('@/lib/user-section/build-agent-session-user-section');
    const contextModule = await import('@/lib/user-section/fetch-agent-prompt-context');

    buildVoiceSessionSystemPrompt = promptModule.buildVoiceSessionSystemPrompt;
    buildAgentSessionUserSection = userSectionModule.buildAgentSessionUserSection;
    fetchAgentPromptContext = contextModule.fetchAgentPromptContext;
  });

  afterAll(() => {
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

  it(`IT-HP-PROMPT-001: loads askable-homepage prompt context from dev DB`, async () => {
    const promptContext = await fetchAgentPromptContext(SITE_ID);

    expect(promptContext.tenantId).toBe('askable');
    expect(promptContext.userId).toBe('askable-system');
    expect(typeof promptContext).toBe('object');
  });

  it(`IT-HP-PROMPT-002: builds User Section for a dev-db user id`, async () => {
    const devUser = await resolveDevTestUser();
    const promptContext = await fetchAgentPromptContext(SITE_ID);

    const userSection = await buildAgentSessionUserSection({
      siteId: SITE_ID,
      sessionId: devUser.sessionId,
      userId: devUser.userId,
      promptContext,
    });

    expect(userSection).not.toBeNull();
    expect(userSection!.text).toContain('[USER_SECTION]');
    expect(userSection!.text).toContain('[TENANT_SECTION]');
    expect(userSection!.estimatedTokens).toBeGreaterThan(0);
    expect(userSection!.blocks.length).toBeGreaterThan(0);

    console.info('[askable-homepage-prompt] user section', {
      devUserSource: devUser.source,
      userId: devUser.userId,
      sessionId: devUser.sessionId,
      estimatedTokens: userSection!.estimatedTokens,
      blockIds: userSection!.blocks.map((b) => b.sectionId),
      warningCount: userSection!.warnings.length,
    });
  });

  it(`IT-HP-PROMPT-003: assembles complete voice session system prompt`, async () => {
    const devUser = await resolveDevTestUser();

    const prompt = await buildVoiceSessionSystemPrompt({
      siteId: SITE_ID,
      sessionId: devUser.sessionId,
      userId: devUser.userId,
      mergeCtx: { siteId: SITE_ID, source: 'voice_proxy' },
    });

    expect(prompt.length).toBeGreaterThan(5_000);
    expect(prompt).toContain('[SYSTEM_PRINCIPLES]');
    expect(prompt).toContain('[GUARDRAILS]');
    expect(prompt).toContain('[USER_SECTION]');

    const systemIdx = prompt.indexOf('[SYSTEM_PRINCIPLES]');
    const guardrailsIdx = prompt.indexOf('[GUARDRAILS]');
    const userIdx = prompt.indexOf('[USER_SECTION]');
    const businessIdx = prompt.indexOf('[BUSINESS_CONTEXT]');
    expect(systemIdx).toBeLessThan(guardrailsIdx);
    expect(guardrailsIdx).toBeLessThan(userIdx);

    if (businessIdx >= 0) {
      const businessBlock = prompt.slice(businessIdx, businessIdx + 2000);
      expect(businessBlock).not.toContain('[SYSTEM_PRINCIPLES]');
      expect(businessBlock).not.toContain('[GUARDRAILS]');
    }

    const systemPrinciplesCount = prompt.split('[SYSTEM_PRINCIPLES]').length - 1;
    expect(systemPrinciplesCount).toBe(1);

    console.info('[askable-homepage-prompt] full prompt', {
      devUserSource: devUser.source,
      userId: devUser.userId,
      sessionId: devUser.sessionId,
      promptLength: prompt.length,
      hasAgentKnowledge: prompt.includes('[AGENT_KNOWLEDGE]'),
      hasLongTermContext: prompt.includes('[LONG_TERM_CONTEXT]'),
    });
  });
});
