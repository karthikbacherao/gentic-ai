/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — buildMultimodalSessionSystemPrompt (Phase 1).
 */

import { describe, expect, it, vi } from 'vitest';

import { TOOL_CALL_VOICE_UX_INSTRUCTION } from '@/lib/gemini-live/live-audio';
import {
  TOOL_CALL_TEXT_UX_INSTRUCTION,
  buildMultimodalSessionSystemPrompt,
} from '@/lib/user-section/build-multimodal-session-prompt';

vi.mock('@/lib/user-section/fetch-agent-prompt-context', () => ({
  fetchAgentPromptContext: vi.fn(() =>
    Promise.resolve({
      role: 'support',
      industry: 'saas',
      guardrails: [],
      voiceParameters: {},
    }),
  ),
}));

vi.mock('@/prompts/builder', () => ({
  buildSystemSection: vi.fn(() => '[SYSTEM_SECTION]\nTest system'),
}));

vi.mock('@/lib/user-section/build-agent-session-user-section', () => ({
  buildAgentSessionUserSection: vi.fn(() =>
    Promise.resolve({
      text: '[USER_SECTION]\nTest user context',
      blocks: [],
      estimatedTokens: 10,
      warnings: [],
    }),
  ),
}));

vi.mock('@/lib/utils/system-prompt', () => ({
  buildLegacyUserSupplements: vi.fn(() => ''),
}));

vi.mock('@/lib/user-section/log-voice-session-prompt-debug', () => ({
  logVoiceSessionPromptDebug: vi.fn(),
}));

vi.mock('@/prompts/report-system-sizing', () => ({
  reportSystemPromptSizing: vi.fn(),
}));

describe('buildMultimodalSessionSystemPrompt (P1-U06)', () => {
  it('includes user section and text tool UX; excludes voice hold phrases', async () => {
    const prompt = await buildMultimodalSessionSystemPrompt({
      siteId: 'agent-1',
      sessionId: 'session-1',
      userId: 'user-1',
    });

    expect(prompt).toContain('[SYSTEM_SECTION]');
    expect(prompt).toContain('[USER_SECTION]');
    expect(prompt).toContain(TOOL_CALL_TEXT_UX_INSTRUCTION);
    expect(prompt).toContain('[LIVE_VISION_CONTEXT]');
    expect(prompt).not.toContain(TOOL_CALL_VOICE_UX_INSTRUCTION);
  });
});
