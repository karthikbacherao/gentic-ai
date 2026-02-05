import { describe, it, expect } from 'vitest';
import {
  validateExotelWebhookMessage,
  mapExotelToInternalEvent,
  isConversationClosureMessage,
  type ExotelInternalEvent,
} from '@/lib/voice/exotelAgentUtils';
import type {
  ExotelConnectedMessage,
  ExotelStartMessage,
  ExotelStopMessage,
} from '@/lib/websocket/protocols/types';

// UT-EXO-001/002/003: Exotel Phone Call Agent unit-level helpers

describe('Exotel webhook validation and mapping (UT-EXO-001/002)', () => {
  it('rejects start messages with missing required fields (UT-EXO-001)', () => {
    // Missing start payload entirely
    expect(() =>
      validateExotelWebhookMessage({ event: 'start' }),
    ).toThrow(/missing start payload/i);

    // Missing call_sid
    expect(() =>
      validateExotelWebhookMessage({
        event: 'start',
        start: {
          stream_sid: 'abc',
          account_sid: 'acct',
          from: '+1000000',
          to: '+2000000',
          media_format: { encoding: 'pcm16', sample_rate: '8000' },
        },
      }),
    ).toThrow(/missing call_sid/i);
  });

  it('maps connected and stop events into internal call events (UT-EXO-002)', () => {
    const connected: ExotelConnectedMessage = { event: 'connected' };
    const start: ExotelStartMessage = {
      event: 'start',
      sequence_number: 1,
      stream_sid: 'stream-1',
      start: {
        stream_sid: 'stream-1',
        call_sid: 'call-123',
        account_sid: 'acct',
        from: '+1000000',
        to: '+2000000',
        media_format: { encoding: 'pcm16', sample_rate: '8000' },
      },
    };
    const stop: ExotelStopMessage = {
      event: 'stop',
      sequence_number: 2,
      stream_sid: 'stream-1',
      stop: {
        call_sid: 'call-123',
        account_sid: 'acct',
        reason: 'completed',
      },
    };

    const connectedEvent = mapExotelToInternalEvent(connected) as ExotelInternalEvent;
    expect(connectedEvent).toEqual({ type: 'CALL_CONNECTED' });

    const startedEvent = mapExotelToInternalEvent(start) as ExotelInternalEvent;
    expect(startedEvent).toEqual({ type: 'CALL_STARTED', callSid: 'call-123' });

    const completedEvent = mapExotelToInternalEvent(stop) as ExotelInternalEvent;
    expect(completedEvent).toEqual({
      type: 'CALL_COMPLETED',
      callSid: 'call-123',
      reason: 'completed',
    });
  });
});

describe('Exotel conversation closure decision helper (UT-EXO-003)', () => {
  it('detects closure phrases in agent messages', () => {
    expect(
      isConversationClosureMessage('Thank you for calling, have a great day!'),
    ).toBe(true);
    expect(isConversationClosureMessage('Thanks for calling, goodbye.')).toBe(true);
    expect(isConversationClosureMessage('I will end this call now.')).toBe(true);
  });

  it('does not mark ongoing conversational messages as closure', () => {
    expect(
      isConversationClosureMessage(
        'Is there anything else I can help you with today?',
      ),
    ).toBe(false);
    expect(
      isConversationClosureMessage('Let me check that information for you, one moment please.'),
    ).toBe(false);
  });
});

