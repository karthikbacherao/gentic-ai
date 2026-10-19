/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';

import {
  extractVisibleAssistantResponse,
  isLikelyThinkingMonologue,
  isThoughtPart,
} from '@/lib/chat/extract-visible-response';

describe('extract-visible-response', () => {
  it('passes through normal replies', () => {
    expect(extractVisibleAssistantResponse('Hi, how can I help?')).toBe('Hi, how can I help?');
  });

  it('extracts Response section and drops Thoughts/Decisions', () => {
    const raw = `**Thoughts**
I should greet the user and offer help.

**Decisions**
Keep it short.

**Response**
Hello! How can I help you today?`;
    expect(extractVisibleAssistantResponse(raw)).toBe('Hello! How can I help you today?');
  });

  it('detects thinking monologues without a Response section', () => {
    expect(
      isLikelyThinkingMonologue(`**Thoughts**
I've been instructed to be helpful.`),
    ).toBe(true);
    expect(extractVisibleAssistantResponse(`**Thoughts**\nI've been instructed to be helpful.`)).toBe(
      '',
    );
  });

  it('identifies Gemini thought parts', () => {
    expect(isThoughtPart({ thought: true, text: 'internal' })).toBe(true);
    expect(isThoughtPart({ text: 'hello' })).toBe(false);
  });

  it('strips plan: numbered steps and keeps the spoken reply', () => {
    const raw =
      'plan:\n1. Respond with "Hi there!"\n2. Ask "What can I help you with today?" to encourage the user to state their query.Hi there! What can I help you with today?';
    expect(isLikelyThinkingMonologue(raw.slice(0, 40))).toBe(true);
    expect(extractVisibleAssistantResponse(raw)).toBe(
      'Hi there! What can I help you with today?',
    );
  });
});
