/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('@/lib/user-section/build-agent-session-user-section', () => ({
  buildAgentSessionUserSection: vi.fn(),
}));

vi.mock('@/lib/user-section/fetch-agent-prompt-context', () => ({
  fetchAgentPromptContext: vi.fn(),
}));

vi.mock('@/lib/user-section/log-voice-session-prompt-debug', () => ({
  logVoiceSessionPromptDebug: vi.fn(),
}));

vi.mock('@/lib/utils/logger', () => ({
  createLogger: () => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  }),
}));

import { buildAgentSessionUserSection } from '@/lib/user-section/build-agent-session-user-section';
import { fetchAgentPromptContext } from '@/lib/user-section/fetch-agent-prompt-context';
import { logVoiceSessionPromptDebug } from '@/lib/user-section/log-voice-session-prompt-debug';
import { buildVoiceSessionSystemPrompt } from '@/lib/user-section/build-voice-session-prompt';

describe('buildVoiceSessionSystemPrompt', () => {
  beforeEach(() => {
    vi.mocked(fetchAgentPromptContext).mockResolvedValue({
      role: 'customer_support',
      agentType: 'website',
      industry: 'e_commerce',
    });
    vi.mocked(buildAgentSessionUserSection).mockResolvedValue({
      text: '[USER_SECTION]\n\n[TENANT]\nHello tenant\n\n[AGENT_KNOWLEDGE]\nProduct info',
      blocks: [],
      estimatedTokens: 100,
      budgetTokens: 4000,
      warnings: [],
      metadata: {
        blocks: [],
        totalEstimatedTokens: 100,
        warningCount: 0,
        durationMs: 1,
      },
    });
  });

  it('composes hierarchical system section, user section, and supplements', async () => {
    const prompt = await buildVoiceSessionSystemPrompt({
      siteId: 'site-1',
      sessionId: 'session-1',
      userId: 'fp-abc',
      leadsQualConfig: {
        qualifyingQuestions: ['What is your budget?'],
      },
    });

    expect(prompt).toContain('[SYSTEM_PRINCIPLES]');
    expect(prompt).toContain('[GUARDRAILS]');
    expect(prompt).toContain('[USER_SECTION]');
    expect(prompt).toContain('[LEADS_QUAL]');
    expect(prompt).toContain('[AGENT_KNOWLEDGE]');
    expect(buildAgentSessionUserSection).toHaveBeenCalledWith(
      expect.objectContaining({
        siteId: 'site-1',
        sessionId: 'session-1',
        promptContext: expect.objectContaining({ role: 'customer_support' }),
      }),
    );
    expect(logVoiceSessionPromptDebug).toHaveBeenCalledWith(
      expect.objectContaining({
        source: 'voice_proxy',
        phase: 'build',
        sessionId: 'session-1',
        siteId: 'site-1',
        systemSection: expect.stringContaining('[SYSTEM_PRINCIPLES]'),
        userSection: expect.stringContaining('[USER_SECTION]'),
      }),
    );
  });

  it('includes TOOL_CALL_VOICE_UX in composed voice session prompt (TC-U-12)', async () => {
    const { TOOL_CALL_VOICE_UX_INSTRUCTION } = await import('@/lib/gemini-live/native-audio-live');
    const prompt = await buildVoiceSessionSystemPrompt({
      siteId: 'site-1',
      sessionId: 'session-1',
      userId: 'fp-abc',
    });

    expect(prompt).toContain(TOOL_CALL_VOICE_UX_INSTRUCTION);
  });
});
