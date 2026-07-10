/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/gemini-live/live-api-multimodal/flash-live-3_1/ws-realtime-input
 *
 * Flash Live 3.1 multimodal realtime input — text, attachment, video frame forwarding.
 */

export {
  buildFlashLive31GeminiConnectionTextMessage as buildFlashLive31MultimodalTextMessage,
} from '../../live-api-voice/flash-live-3_1/gemini-connection-realtime-input';

export { buildLiveTextRealtimeInputMessage, buildLiveVideoRealtimeInputMessage } from '../../live-api-common';
