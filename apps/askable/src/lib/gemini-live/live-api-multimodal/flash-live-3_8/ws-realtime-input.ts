/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/gemini-live/live-api-multimodal/flash-live-3_8/ws-realtime-input
 *
 * Flash Live 3.8 multimodal realtime input — text, attachment, video frame forwarding.
 */

export {
  buildFlashLive38GeminiConnectionTextMessage as buildFlashLive38MultimodalTextMessage,
} from '../../live-api-voice/flash-live-3_8/gemini-connection-realtime-input';

export { buildLiveTextRealtimeInputMessage, buildLiveVideoRealtimeInputMessage } from '../../live-api-common';
