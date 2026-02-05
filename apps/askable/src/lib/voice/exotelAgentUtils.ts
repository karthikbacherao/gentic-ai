import type {
  ExotelIncomingMessage,
  ExotelConnectedMessage,
  ExotelStartMessage,
  ExotelStopMessage,
} from '@/lib/websocket/protocols/types';

export type ExotelInternalEvent =
  | { type: 'CALL_CONNECTED' }
  | { type: 'CALL_STARTED'; callSid: string }
  | { type: 'CALL_COMPLETED'; callSid: string; reason: string }
  | { type: 'CALL_NO_RESPONSE'; reason: string };

/**
 * Validate basic structure of an Exotel webhook message.
 * Throws an Error when required fields are missing so callers can treat it as invalid.
 */
export function validateExotelWebhookMessage(message: any): ExotelIncomingMessage {
  if (!message || typeof message !== 'object') {
    throw new Error('Invalid Exotel message: expected object');
  }

  if (!message.event || typeof message.event !== 'string') {
    throw new Error('Invalid Exotel message: missing event type');
  }

  switch (message.event) {
    case 'start': {
      const start = message.start;
      if (!start || typeof start !== 'object') {
        throw new Error('Invalid Exotel start message: missing start payload');
      }
      if (!start.call_sid) {
        throw new Error('Invalid Exotel start message: missing call_sid');
      }
      if (!start.stream_sid && !message.stream_sid) {
        throw new Error('Invalid Exotel start message: missing stream_sid');
      }
      return message as ExotelStartMessage;
    }
    case 'connected':
    case 'media':
    case 'dtmf':
    case 'stop':
    case 'mark':
    case 'clear':
    case 'error':
      return message as ExotelIncomingMessage;
    default:
      throw new Error(`Invalid Exotel message: unknown event "${message.event}"`);
  }
}

/**
 * Map a validated ExotelIncomingMessage to a simplified internal call event.
 */
export function mapExotelToInternalEvent(message: ExotelIncomingMessage): ExotelInternalEvent | null {
  if (message.event === 'connected') {
    return { type: 'CALL_CONNECTED' };
  }

  if (message.event === 'start') {
    const start = (message as ExotelStartMessage).start;
    return { type: 'CALL_STARTED', callSid: start.call_sid };
  }

  if (message.event === 'stop') {
    const stop = (message as ExotelStopMessage).stop;
    return { type: 'CALL_COMPLETED', callSid: stop.call_sid, reason: stop.reason };
  }

  return null;
}

/**
 * Heuristic decision helper to detect when an agent message indicates conversation closure.
 */
export function isConversationClosureMessage(agentText: string): boolean {
  const text = agentText.toLowerCase();
  const closurePhrases = [
    'thank you for calling',
    'thanks for calling',
    'have a great day',
    'have a nice day',
    'goodbye',
    'bye for now',
    'disconnecting this call',
    'i will end this call',
  ];

  return closurePhrases.some((phrase) => text.includes(phrase));
}

