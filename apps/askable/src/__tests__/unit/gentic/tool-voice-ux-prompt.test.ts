/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * TC-U-12 extension: system prompt includes TOOL_CALL_VOICE_UX.
 */

import { describe, expect, it } from 'vitest';

import { ASKABLE_AGENT_SYSTEM_PROMPT } from '@/lib/config/ai';
import { TOOL_CALL_VOICE_UX_INSTRUCTION } from '@/lib/gemini-live/native-audio-live';

describe('native audio tool-call voice UX prompts (TC-U-12)', () => {
  it('ASKABLE_AGENT_SYSTEM_PROMPT includes TOOL_CALL_VOICE_UX block', () => {
    expect(ASKABLE_AGENT_SYSTEM_PROMPT).toContain('[TOOL_CALL_VOICE_UX]');
    expect(ASKABLE_AGENT_SYSTEM_PROMPT).toContain(TOOL_CALL_VOICE_UX_INSTRUCTION);
  });

  it('TOOL_CALL_VOICE_UX requires spoken hold phrase before tool invocation', () => {
    expect(TOOL_CALL_VOICE_UX_INSTRUCTION.toLowerCase()).toContain('before you invoke any tool');
    expect(TOOL_CALL_VOICE_UX_INSTRUCTION.toLowerCase()).toContain('speak');
  });
});
