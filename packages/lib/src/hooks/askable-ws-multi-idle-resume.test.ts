/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';

import {
  parseWsMultiInboundMessage,
  reduceWsMultiInboundMessage,
} from './askable-ws-multi-reducer';
import { initialWsMultiReducerState } from './askable-ws-multi-types';

describe('askable-ws-multi idle/resume inbound', () => {
  it('parses session_idle and session_resumed', () => {
    expect(
      parseWsMultiInboundMessage({
        type: 'session_idle',
        reason: 'idle',
        canResume: true,
        resumeUntilMs: 123,
      }),
    ).toEqual({
      type: 'session_idle',
      reason: 'idle',
      canResume: true,
      resumeUntilMs: 123,
    });
    expect(parseWsMultiInboundMessage({ type: 'session_resumed', method: 'transcript_replay' })).toEqual({
      type: 'session_resumed',
      method: 'transcript_replay',
    });
  });

  it('reduces idle → resumed without clearing messages', () => {
    let state = {
      ...initialWsMultiReducerState,
      messages: [
        {
          id: 'm1',
          role: 'user' as const,
          text: 'hi',
          turnId: 't1',
          createdAt: 1,
        },
      ],
    };
    state = reduceWsMultiInboundMessage(state, {
      type: 'session_idle',
      reason: 'No user response',
      canResume: true,
      resumeUntilMs: 999,
    });
    expect(state.sessionLifecycle).toBe('idle');
    expect(state.messages).toHaveLength(1);
    state = reduceWsMultiInboundMessage(state, {
      type: 'session_resumed',
      method: 'resumption_handle',
    });
    expect(state.sessionLifecycle).toBe('active');
    expect(state.messages).toHaveLength(1);
  });
});
