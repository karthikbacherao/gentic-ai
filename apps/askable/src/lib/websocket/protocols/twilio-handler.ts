import WebSocket from 'ws';
import { createLogger } from '@/lib/utils/logger';
import { SessionInfo } from './types';
import {
  handleExotelConnection,
  validateExotelWebhookMessage,
  mapExotelToInternalEvent,
  isConversationClosureMessage,
} from './exotel-handler';
import { reportTwilioWsPhoneCallLead } from '@/lib/utils/ga4-measurement-protocol';

const logger = createLogger('twilio-protocol');

function reportLeadFromTwilioStart(
  startPayload: Record<string, unknown> | undefined,
  session: SessionInfo | null,
  phoneNumberFromUrl?: string | null,
): void {
  const start =
    startPayload && typeof startPayload === 'object'
      ? (startPayload as {
          call_sid?: string;
          callSid?: string;
          stream_sid?: string;
          streamSid?: string;
          from?: string;
          to?: string;
        })
      : undefined;

  reportTwilioWsPhoneCallLead({
    callSid: start?.call_sid || start?.callSid || null,
    streamSid: start?.stream_sid || start?.streamSid || null,
    from: start?.from || phoneNumberFromUrl || null,
    to: start?.to || null,
    sessionId: session?.sessionId || null,
  });
}

function tryParseJson(input: WebSocket.RawData): any | null {
  try {
    if (typeof input === 'string') return JSON.parse(input);
    if (Buffer.isBuffer(input)) return JSON.parse(input.toString('utf8'));
    if (input instanceof ArrayBuffer) return JSON.parse(Buffer.from(input).toString('utf8'));
    if (Array.isArray(input)) return JSON.parse(Buffer.concat(input).toString('utf8'));
    return null;
  } catch {
    return null;
  }
}

function toTextPayload(value: unknown): string {
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

function decodeMuLawByte(uByte: number): number {
  const inverted = (~uByte) & 0xff;
  const sign = (inverted & 0x80) ? -1 : 1;
  const exponent = (inverted >> 4) & 0x07;
  const mantissa = inverted & 0x0f;
  let sample = ((mantissa << 3) + 0x84) << exponent;
  sample -= 0x84;
  return sign * sample;
}

function encodePcm16ToMuLaw(sample: number): number {
  const BIAS = 0x84;
  const CLIP = 32635;

  let pcm = Math.max(-32768, Math.min(32767, sample));
  let sign = 0;
  if (pcm < 0) {
    sign = 0x80;
    pcm = -pcm;
  }
  if (pcm > CLIP) pcm = CLIP;
  pcm += BIAS;

  let exponent = 7;
  for (let expMask = 0x4000; (pcm & expMask) === 0 && exponent > 0; exponent--, expMask >>= 1) {
    // no-op
  }
  const mantissa = (pcm >> (exponent + 3)) & 0x0f;
  return (~(sign | (exponent << 4) | mantissa)) & 0xff;
}

function convertTwilioMuLawToPcm16Base64(base64MuLaw: string): string {
  try {
    const muLaw = Buffer.from(base64MuLaw, 'base64');
    if (muLaw.length === 0) return base64MuLaw;

    const pcm = Buffer.allocUnsafe(muLaw.length * 2);
    for (let i = 0; i < muLaw.length; i++) {
      pcm.writeInt16LE(decodeMuLawByte(muLaw[i]), i * 2);
    }
    return pcm.toString('base64');
  } catch {
    return base64MuLaw;
  }
}

function convertPcm16ToTwilioMuLawBase64(base64Pcm16: string): string {
  try {
    const pcm = Buffer.from(base64Pcm16, 'base64');
    if (pcm.length < 2) return base64Pcm16;

    const evenLength = pcm.length - (pcm.length % 2);
    const muLaw = Buffer.allocUnsafe(evenLength / 2);
    for (let i = 0; i < evenLength; i += 2) {
      const sample = pcm.readInt16LE(i);
      muLaw[i / 2] = encodePcm16ToMuLaw(sample);
    }
    return muLaw.toString('base64');
  } catch {
    return base64Pcm16;
  }
}

function normalizeTwilioIncomingMessage(message: any): any {
  if (!message || typeof message !== 'object') return message;

  const out = { ...message };
  if (out.sequenceNumber != null && out.sequence_number == null) {
    out.sequence_number = Number(out.sequenceNumber);
  }
  if (out.streamSid && !out.stream_sid) {
    out.stream_sid = out.streamSid;
  }
  if (!out.event && out.media?.payload) {
    out.event = 'media';
  }

  if (out.start && typeof out.start === 'object') {
    const start = { ...out.start };
    if (start.callSid && !start.call_sid) start.call_sid = start.callSid;
    if (start.accountSid && !start.account_sid) start.account_sid = start.accountSid;
    if (start.streamSid && !start.stream_sid) start.stream_sid = start.streamSid;
    if (start.customParameters && !start.custom_parameters) {
      start.custom_parameters = start.customParameters;
    }
    if (start.mediaFormat && !start.media_format) {
      start.media_format = {
        encoding: start.mediaFormat.encoding,
        sample_rate: String(start.mediaFormat.sampleRate ?? 8000),
        bit_rate: start.mediaFormat.bitRate ? String(start.mediaFormat.bitRate) : undefined,
      };
    }
    out.start = start;
    if (!out.stream_sid && start.stream_sid) {
      out.stream_sid = start.stream_sid;
    }
  }

  if (out.stop && typeof out.stop === 'object') {
    const stop = { ...out.stop };
    if (stop.callSid && !stop.call_sid) stop.call_sid = stop.callSid;
    if (stop.accountSid && !stop.account_sid) stop.account_sid = stop.accountSid;
    out.stop = stop;
  }

  // Handle variants where streamSid is nested under media
  if (!out.stream_sid && out.media?.streamSid) {
    out.stream_sid = out.media.streamSid;
  }

  // Twilio media payload is G.711 μ-law. Exotel handler expects 16-bit PCM.
  if (out.event === 'media' && typeof out.media?.payload === 'string') {
    out.media = {
      ...out.media,
      payload: convertTwilioMuLawToPcm16Base64(out.media.payload),
    };
  }

  return out;
}

function normalizeExotelOutgoingToTwilio(message: any): any {
  if (!message || typeof message !== 'object') return message;
  const out = { ...message };
  if (out.sequence_number != null && out.sequenceNumber == null) {
    out.sequenceNumber = out.sequence_number;
    delete out.sequence_number;
  }
  if (out.stream_sid && !out.streamSid) {
    out.streamSid = out.stream_sid;
    delete out.stream_sid;
  }

  // Exotel handler emits 16-bit PCM for telephony; Twilio expects G.711 μ-law payload.
  if (out.event === 'media' && typeof out.media?.payload === 'string') {
    out.media = {
      ...out.media,
      payload: convertPcm16ToTwilioMuLawBase64(out.media.payload),
    };
  }

  return out;
}

export async function handleTwilioConnection(
  clientWs: WebSocket,
  session: SessionInfo | null,
  onSessionCreated?: (session: SessionInfo) => void,
  sampleRate: number = 8000,
  phoneNumberFromUrl?: string | null
): Promise<void> {
  const rawSend = clientWs.send.bind(clientWs);
  const rawOn = clientWs.on.bind(clientWs);
  let startForwarded = false;

  (clientWs as any).send = (data: WebSocket.RawData, cb?: (err?: Error) => void) => {
    const parsed = tryParseJson(data);
    if (!parsed) {
      return rawSend(data, cb as any);
    }
    const twilioMessage = normalizeExotelOutgoingToTwilio(parsed);
    return rawSend(toTextPayload(twilioMessage), cb as any);
  };

  (clientWs as any).on = (event: string, listener: (...args: any[]) => void) => {
    if (event !== 'message') {
      return rawOn(event as any, listener as any);
    }
    const wrapped = (data: WebSocket.RawData, ...rest: any[]) => {
      const parsed = tryParseJson(data);
      if (!parsed) {
        listener(data, ...rest);
        return;
      }
      const exotelShape = normalizeTwilioIncomingMessage(parsed);

      // Twilio streams can occasionally attach after the initial start frame was missed.
      // If first packet is media, synthesize an Exotel-style start to unblock the Exotel pacer.
      if (!startForwarded && exotelShape?.event === 'media') {
        const streamSid = exotelShape.stream_sid || exotelShape.streamSid || exotelShape.media?.streamSid;
        const syntheticStart = {
          event: 'start',
          stream_sid: streamSid || 'twilio-stream',
          sequence_number: 0,
          start: {
            stream_sid: streamSid || 'twilio-stream',
            call_sid:
              exotelShape.call_sid ||
              exotelShape.callSid ||
              exotelShape.stop?.call_sid ||
              exotelShape.start?.call_sid ||
              'twilio-call',
            account_sid:
              exotelShape.account_sid ||
              exotelShape.accountSid ||
              exotelShape.start?.account_sid ||
              'twilio-account',
            from: phoneNumberFromUrl || '',
            to: '',
            custom_parameters: exotelShape.start?.custom_parameters || {},
            media_format: {
              encoding: 'audio/x-mulaw',
              sample_rate: String(sampleRate || 8000),
            },
          },
        };
        startForwarded = true;
        logger.warn('⚠️ [Twilio] Synthesizing start event from media', {
          streamSid: syntheticStart.stream_sid,
          callSid: syntheticStart.start.call_sid,
        });
        reportLeadFromTwilioStart(syntheticStart.start, session, phoneNumberFromUrl);
        listener(toTextPayload(syntheticStart), ...rest);
      } else if (exotelShape?.event === 'start') {
        startForwarded = true;
        reportLeadFromTwilioStart(exotelShape.start, session, phoneNumberFromUrl);
      }

      listener(toTextPayload(exotelShape), ...rest);
    };
    return rawOn(event as any, wrapped as any);
  };

  logger.info('🔌 [Twilio] Delegating to Exotel protocol handler', {
    hasSession: !!session,
    sessionId: session?.sessionId,
    sampleRate,
  });

  await handleExotelConnection(
    clientWs,
    session,
    onSessionCreated,
    sampleRate,
    phoneNumberFromUrl,
    'twilio'
  );
}

export { validateExotelWebhookMessage as validateTwilioWebhookMessage };
export { mapExotelToInternalEvent as mapTwilioToInternalEvent };
export { isConversationClosureMessage as isTwilioConversationClosureMessage };
