import { describe, expect, it } from 'vitest';
import {
  createTurnEnvelope,
  createTraceCorrelationId,
  isValidInputModality,
  parseTurnEnvelope,
  withTurnEnvelope,
} from '@/lib/multimodal/turn-envelope';

describe('turn envelope (P5-U01)', () => {
  it('creates required B9 fields with chat channel default', () => {
    const envelope = createTurnEnvelope({
      turnId: 'turn_user_1',
      inputModality: 'text',
    });

    expect(envelope.channelType).toBe('chat');
    expect(envelope.turnId).toBe('turn_user_1');
    expect(envelope.traceCorrelationId).toMatch(/^trace_turn_user_1_/);
    expect(envelope.inputModality).toBe('text');
  });

  it('reuses provided traceCorrelationId', () => {
    const envelope = createTurnEnvelope({
      turnId: 'turn_assistant_1',
      inputModality: 'text',
      traceCorrelationId: 'trace_fixed_123',
    });
    expect(envelope.traceCorrelationId).toBe('trace_fixed_123');
  });

  it('withTurnEnvelope merges onto outbound WS payloads', () => {
    const envelope = createTurnEnvelope({
      turnId: 'turn_1',
      inputModality: 'image',
    });
    const message = withTurnEnvelope(
      { type: 'attachment_accepted', attachmentId: 'att_1' },
      envelope,
    );
    expect(message).toMatchObject({
      type: 'attachment_accepted',
      attachmentId: 'att_1',
      channelType: 'chat',
      turnId: 'turn_1',
      traceCorrelationId: envelope.traceCorrelationId,
      inputModality: 'image',
    });
  });

  it('parseTurnEnvelope validates inputModality enum', () => {
    expect(isValidInputModality('screen_share')).toBe(true);
    expect(isValidInputModality('not-a-modality')).toBe(false);
    expect(
      parseTurnEnvelope({
        channelType: 'chat',
        turnId: 't1',
        traceCorrelationId: 'trace_1',
        inputModality: 'workflow',
      }),
    ).toMatchObject({ inputModality: 'workflow' });
    expect(
      parseTurnEnvelope({
        channelType: 'chat',
        turnId: 't1',
        traceCorrelationId: 'trace_1',
        inputModality: 'invalid',
      }),
    ).toBeNull();
  });

  it('createTraceCorrelationId is unique per call', () => {
    const a = createTraceCorrelationId('turn_a');
    const b = createTraceCorrelationId('turn_a');
    expect(a).not.toBe(b);
  });
});
