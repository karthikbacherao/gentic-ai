/**
 * Protocol Types and Interfaces
 */

import type { AgentSessionPolicy, SessionLifecycleStatus } from '../session-policy';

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
  /** Browser/widget fingerprint; used as AgentMem **`userId`** for anonymous voice users. */
  fingerprint: string;
  /** Agent tenant id (Prisma); forwarded to AgentMem as **`X-Tenant-Id`**. */
  tenantId?: string;
  systemPrompt: string;
  apiKey: string;
  model: string;
  language: string;
  sampleRate?: number; // Optional: Sample rate for Exotel connections (8000, 16000, or 24000)
  /** Telephony intro PCM variant (`indian-english` | `us-english`). Set in get-vapi-url when known. */
  preambleVariant?: 'indian-english' | 'us-english';
  /** Business / outgoing line used to pick preamble (E.164 or normalized digits). */
  preambleBusinessPhone?: string;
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
  /** When true, exposes workflow start/schedule tools on voice (P1X-9). */
  enableWorkflowTools?: boolean;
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
  /** AS-W-2-6: handoff config (phone numbers, qualification, provider) for this session. */
  handoffConfig?: {
    handoffPhoneNumbers?: string[];
    qualificationConfig?: { guidelines?: string; questions?: string[]; minAnswers?: number };
    telephonyProvider?: 'exotel' | 'twilio' | 'auto';
  };
  /** Resolved Gemini prebuilt voice name (e.g. Orus, Aoede, Puck) from agent voiceParameters/voiceName. */
  voiceName?: string;
  /** AS-WIDGET-2-8: Form fields for voice form mode; when set, update_form_field tool is enabled and form is filled live. */
  formFields?: FormFieldSchema[];
  /** When false, disables the trigger_customer_call tool even if e-commerce is enabled. Defaults to enabled. */
  enableTriggerCustomerCall?: boolean;
  /** When false, disables the navigate_dashboard_tab tool. Defaults to enabled. */
  enableNavigateDashboardTab?: boolean;

  // --- Playground / website session overrides (stored on Redis session; consumed by voice-proxy.js) ---
  /** When true, session was created from the Askable playground; enables playground-only behavior. */
  isPlaygroundSession?: boolean;
  /**
   * When automatic detection is true (default), Gemini handles start/end of speech.
   * When false, server-side VAD in voice-proxy.js is used (manual activity markers).
   */
  playgroundGeminiAutomaticDetection?: boolean;
  /** Gemini automatic activity: start sensitivity (ignored when server VAD is active). */
  playgroundSpeechStartSensitivity?: 'high' | 'medium' | 'low';
  /** Gemini automatic activity: end sensitivity (ignored when server VAD is active). */
  playgroundSpeechEndSensitivity?: 'high' | 'medium' | 'low';
  /** Gemini automatic activity: silence duration before end of speech (ms). */
  playgroundSilenceDurationMs?: number;
  /** Gemini automatic activity: prefix padding (ms). */
  playgroundPrefixPaddingMs?: number;
  /** Optional: override native audio model id suffix (see ASKABLE_NATIVE_AUDIO_MODEL_ID in config/ai.ts). */
  playgroundModelId?: string;
  /** Playground persona label (e.g. Customer support) — appended to system prompt. */
  playgroundAgentKind?: string;
  /** Free-form version label for the playground — appended to system prompt. */
  playgroundAgentVersionLabel?: string;
  /** Optional explicit agent id override for logging/summary (defaults to siteId). */
  playgroundAgentIdLabel?: string;
  /** Voice style / delivery hints — appended to system prompt. */
  playgroundVoiceStyle?: string;
  /** Voice gender persona hint — appended to system prompt. */
  playgroundVoiceGender?: string;
  /** When true, instruct the model to handle multiple languages gracefully. */
  playgroundMultilingual?: boolean;
  /** Thinking depth hint: brief | balanced | thorough — appended to system prompt. */
  playgroundThinkingDepth?: 'brief' | 'balanced' | 'thorough';
  /** When set, conversation summary email is sent here (playground) in addition to normal rules. */
  playgroundSummaryEmail?: string;
  /** Playground: allow user to interrupt while agent audio is playing (website voice-proxy path). Default true. */
  playgroundAllowUserInterruptions?: boolean;
  /** Playground: 0 = least sensitive to post-agent pickup (longer barge-in guard), 100 = most sensitive. */
  playgroundInterruptionSensitivity?: number;
  /**
   * Playground: when true, recover faster after interruptions; when false, longer guard helps ignore
   * false-positive cut-ins so the agent can continue.
   */
  playgroundContinueAfterFalseInterruption?: boolean;
  /** Playground: single knob for user speech detection (maps to start/end sensitivity server-side). */
  playgroundUserSpeechSensitivity?: 'high' | 'medium' | 'low';
  /** Playground: ms of pause before an utterance is committed (silence / end-of-speech tuning). */
  playgroundPauseCommitMs?: number;

  /**
   * Live API session qualifier — `live-api-voice` (default) or `live-api-multimodal` (text-primary).
   */
  qualifier?: 'live-api-voice' | 'live-api-multimodal';
  /** Widget type that created this session (e.g. `askable-ws`, `askable-ws-multi`). */
  widgetType?: string;
  /** When true (default for multimodal text), client suppresses agent audio playback. */
  textModeSuppressAudio?: boolean;

  /** Normalized idle / resume / hard-end policy (from agent config ± playground override). */
  sessionPolicy?: AgentSessionPolicy;
  /** Conversation lifecycle for idle/resume. */
  lifecycleStatus?: SessionLifecycleStatus;
  /** Soft-idle timestamp (ms). */
  idleAt?: number;
  /** Soft-idle reason. */
  idleReason?: string;
  /** Absolute ms until which resume is allowed. */
  resumeUntil?: number;
  /** Gemini Live session resumption handle (if received). */
  resumptionHandle?: string;
  /** When the resumption handle was last updated (ms). */
  resumptionUpdatedAt?: number;
  /** Persisted transcript snapshot for idle resume / replay. */
  conversationSnapshot?: Array<{ role: 'user' | 'assistant'; content: string }>;
  /** Wall-clock conversation start (ms) — used for hardEndTimeoutMs across reconnects. */
  conversationStartedAt?: number;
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

