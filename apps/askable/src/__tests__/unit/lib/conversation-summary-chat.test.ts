/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — live chat conversation key (Phase 1).
 */

import { describe, expect, it } from 'vitest';

import { getLiveChatConversationKey } from '@/lib/conversation-summary';

describe('conversation-summary chat key (P1-U08)', () => {
  it('matches conversation:live:chat:agent:* pattern', () => {
    expect(getLiveChatConversationKey('agent-123', 'session-456')).toBe(
      'conversation:live:chat:agent:agent-123:session-456',
    );
  });
});
