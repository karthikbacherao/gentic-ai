/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';
import {
  appendUserMessage,
  reduceWsMultiInboundMessage,
} from '@repo/lib/hooks/askable-ws-multi-reducer';
import { initialWsMultiReducerState } from '@repo/lib/hooks/askable-ws-multi-types';

describe('useAskableWsMulti reducer (P2-U09)', () => {
  it('appends text_delta and closes turn on text', () => {
    let state = appendUserMessage(initialWsMultiReducerState, 'Hello', 'user_1');
    state = reduceWsMultiInboundMessage(state, {
      type: 'text_delta',
      text: 'Hi ',
      turnId: 'assistant_1',
    });
    state = reduceWsMultiInboundMessage(state, {
      type: 'text_delta',
      text: 'there',
      turnId: 'assistant_1',
    });
    state = reduceWsMultiInboundMessage(state, {
      type: 'text',
      text: 'Hi there',
      turnId: 'assistant_1',
    });

    expect(state.messages).toHaveLength(2);
    expect(state.messages[0]).toMatchObject({ role: 'user', text: 'Hello' });
    expect(state.messages[1]).toMatchObject({
      role: 'assistant',
      text: 'Hi there',
      streaming: false,
    });
    expect(state.activeAssistantTurnId).toBeNull();
  });

  it('updates workflow_status entries', () => {
    const state = reduceWsMultiInboundMessage(initialWsMultiReducerState, {
      type: 'workflow_status',
      workflowId: 'wf_123',
      status: 'running',
      message: 'Step 1',
      progress: 0.25,
    });

    expect(state.workflows).toHaveLength(1);
    expect(state.workflows[0]).toMatchObject({
      workflowId: 'wf_123',
      status: 'running',
      message: 'Step 1',
      progress: 0.25,
    });
  });
});
