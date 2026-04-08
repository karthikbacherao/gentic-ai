/**
 * Protocol Types and Interfaces
 */

export type ProtocolType = 'website' | 'exotel' | 'twilio';

/** Collected lead/customer data from send_collected_data tool (phone, email, name, qualifiers as string, otherData). */
export interface CollectedData {
  name?: string;
  email?: string;
  phone?: string;
  /** Additional data in text format from the agent (notes, comments, preferences, etc.). */
  otherData?: string;
  [key: string]: unknown;
}

/** AS-WIDGET-2-8: Schema for a form field (from host form DOM). */
export interface FormFieldSchema {
  name: string;
  type?: string;
  label?: string;
  required?: boolean;
}

/** Session outcome for handoff: agent decided to transfer to sales vs not. */
export type HandoffOutcome = 'handoff' | 'no_handoff';

/** Qualifying results and handoff summary stored in session (AS-W-2-6). */
export interface HandoffData {
  /** Answers collected from qualifying questions (e.g. { "budget": "10-20k", "timeline": "this month" }). */
  qualifyingResults?: Record<string, string>;
  /** Short summary for the human agent before transfer (e.g. intent, key details). */
  handoffSummary?: string;
  /** Workflow/action taken during the session for call summary (e.g. "Sales callback initiated via Exotel"). */
  workflowExecuted?: string[];
  /** Session outcome: when 'no_handoff', handoff-config returns empty Response (no transfer). */
  outcome?: HandoffOutcome;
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
  /**
   * When true, enables server-side VAD in `voice-proxy.js`.
   * This disables Gemini automatic activity detection and emits manual
   * activityStart/activityEnd/audioStreamEnd markers based on audio RMS.
   */
  serverVadEnabled?: boolean;
  /**
   * When true, enables server-side ONNX noise reduction for activity detection analysis only.
   * Raw audio sent to Gemini remains unmodified.
   */
  serverNREnabled?: boolean;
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
  /** AS-W-2-6: qualifying results and handoff summary for sales handoff. */
  handoffData?: HandoffData;
  /** AS-W-2-6: when true, handoff flows (callback / transfer) are enabled for this session. */
  enableHandoff?: boolean;
  /** AS-W-2-6: handoff config (phone numbers, qualification) for this session. */
  handoffConfig?: {
    handoffPhoneNumbers?: string[];
    qualificationConfig?: { guidelines?: string; questions?: string[]; minAnswers?: number };
  };
  /** Resolved Gemini prebuilt voice name (e.g. Orus, Aoede, Puck) from agent voiceParameters/voiceName. */
  voiceName?: string;
  /** AS-WIDGET-2-8: Form fields for voice form mode; when set, update_form_field tool is enabled and form is filled live. */
  formFields?: FormFieldSchema[];
  /** When false, disables the trigger_customer_call tool even if e-commerce is enabled. Defaults to enabled. */
  enableTriggerCustomerCall?: boolean;
  /** When false, disables the navigate_dashboard_tab tool. Defaults to enabled. */
  enableNavigateDashboardTab?: boolean;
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

