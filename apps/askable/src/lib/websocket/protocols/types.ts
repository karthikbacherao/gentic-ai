/**
 * Protocol Types and Interfaces
 */

export type ProtocolType = 'website' | 'exotel';

/** Collected lead/customer data from send_collected_data tool (phone, email, name, qualifiers, otherData). */
export interface CollectedData {
  name?: string;
  email?: string;
  phone?: string;
  /** Additional data in text format from the agent (notes, comments, preferences, etc.). */
  otherData?: string;
  [key: string]: unknown;
}

export interface SessionInfo {
  sessionId: string;
  siteId: string;
  fingerprint: string;
  systemPrompt: string;
  apiKey: string;
  model: string;
  language: string;
  sampleRate?: number; // Optional: Sample rate for Exotel connections (8000, 16000, or 24000)
  /** When true, Gemini setup includes send_collected_data tool for leads/data collection agents. */
  collectDataEnabled?: boolean;
  /** When true, enables e-commerce integration features (product search, cart, checkout). */
  enableEcommerce?: boolean;
  /** E-commerce platform configuration (Shopify URL, feature flags). */
  eCommerceConfig?: {
    shopifyUrl?: string;
    enableSearchProducts?: boolean;
    enableAddToCart?: boolean;
    enableBeginCheckout?: boolean;
  };
}

// Exotel Protocol Types
export interface ExotelConnectedMessage {
  event: 'connected';
}

export interface ExotelStartMessage {
  event: 'start';
  sequence_number: number;
  stream_sid: string;
  start: {
    stream_sid: string;
    call_sid: string;
    account_sid: string;
    from: string;
    to: string;
    custom_parameters?: Record<string, string>;
    media_format: {
      encoding: string;
      sample_rate: string;
      bit_rate?: string;
    };
  };
}

export interface ExotelMediaMessage {
  event: 'media';
  sequence_number: number;
  stream_sid: string;
  media: {
    chunk: number;
    timestamp: string;
    payload: string; // Base64 encoded audio
  };
}

export interface ExotelDTMFMessage {
  event: 'dtmf';
  sequence_number: number;
  stream_sid: string;
  dtmf: {
    duration: string;
    digit: string;
  };
}

export interface ExotelStopMessage {
  event: 'stop';
  sequence_number: number;
  stream_sid: string;
  stop: {
    call_sid: string;
    account_sid: string;
    reason: string;
  };
}

export interface ExotelMarkMessage {
  event: 'mark';
  sequence_number: number;
  stream_sid: string;
  mark: {
    name: string;
  };
}

export interface ExotelClearMessage {
  event: 'clear';
  stream_sid: string;
}

export interface ExotelErrorMessage {
  event: 'error';
  sequence_number?: number;
  stream_sid?: string;
  error: {
    code?: string | number;
    message?: string;
  };
}

export type ExotelIncomingMessage =
  | ExotelConnectedMessage
  | ExotelStartMessage
  | ExotelMediaMessage
  | ExotelDTMFMessage
  | ExotelStopMessage
  | ExotelMarkMessage
  | ExotelClearMessage
  | ExotelErrorMessage;

// Exotel Outgoing Messages
export interface ExotelOutgoingMediaMessage {
  event: 'media';
  sequence_number: number;
  stream_sid: string;
  media: {
    chunk: number;
    timestamp: string;
    payload: string; // Base64 encoded audio
  };
}

export interface ExotelOutgoingMarkMessage {
  event: 'mark';
  sequence_number: number;
  stream_sid: string;
  mark: {
    name: string;
  };
}

export interface ExotelOutgoingClearMessage {
  event: 'clear';
  stream_sid: string;
}

export type ExotelOutgoingMessage =
  | ExotelOutgoingMediaMessage
  | ExotelOutgoingMarkMessage
  | ExotelOutgoingClearMessage;

// Website Protocol Types
export interface WebsiteAudioMessage {
  type: 'audio';
  audio: string; // Base64 encoded PCM audio
}

export interface WebsiteAudioStreamEndMessage {
  type: 'audioStreamEnd';
}

export type WebsiteIncomingMessage = WebsiteAudioMessage | WebsiteAudioStreamEndMessage;

