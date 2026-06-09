/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';
import { splitVoiceSessionPromptSections } from '@/lib/user-section/log-voice-session-prompt-debug';

describe('splitVoiceSessionPromptSections', () => {
  it('splits at the canonical system/user boundary', () => {
    const system = '[SYSTEM_PRINCIPLES]\n\nrules';
    const user = '[USER_SECTION]\n\n[TENANT_SECTION]\ntenant copy';
    const full = `${system}\n\n\n${user}`;

    const { systemSection, userSection } = splitVoiceSessionPromptSections(full);

    expect(systemSection).toBe(system);
    expect(userSection).toBe(user);
  });

  it('returns full text as system when boundary is missing', () => {
    const full = '[SYSTEM_PRINCIPLES]\nonly system';
    const { systemSection, userSection } = splitVoiceSessionPromptSections(full);

    expect(systemSection).toBe(full);
    expect(userSection).toBe('');
  });
});
