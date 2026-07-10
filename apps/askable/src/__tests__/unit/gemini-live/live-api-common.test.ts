/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — live-api-common (Phase 0).
 */

import { describe, expect, it, vi } from 'vitest';

import {
  buildLiveTextRealtimeInputMessage,
  buildLiveVideoRealtimeInputMessage,
  canSendLiveApiRealtimeInput,
  isLiveApiSetupCompleteMessage,
  sendLiveTextInput,
  sendLiveVideoInput,
} from '@/lib/gemini-live/live-api-common';

describe('live-api-common (Phase 0)', () => {
  describe('P0-U01: setupComplete gate blocks realtimeInput until ack', () => {
    it('blocks 3.1 realtimeInput until setupComplete + greeting', () => {
      expect(
        canSendLiveApiRealtimeInput('flash-live-3_1', {
          setupSent: true,
          initialMessageSent: false,
        }),
      ).toBe(false);
      expect(
        canSendLiveApiRealtimeInput('flash-live-3_1', {
          setupSent: true,
          initialMessageSent: true,
        }),
      ).toBe(true);
    });

    it('allows 2.5 realtimeInput after setup is sent', () => {
      expect(
        canSendLiveApiRealtimeInput('flash-live-2_5', {
          setupSent: true,
          initialMessageSent: false,
        }),
      ).toBe(true);
    });

    it('isLiveApiSetupCompleteMessage detects setupComplete', () => {
      expect(isLiveApiSetupCompleteMessage({ setupComplete: {} })).toBe(true);
      expect(isLiveApiSetupCompleteMessage({ setup_complete: {} })).toBe(true);
      expect(isLiveApiSetupCompleteMessage({ serverContent: {} })).toBe(false);
    });
  });

  describe('P0-U02: sendLiveTextInput wire shape', () => {
    it('calls sendRealtimeInput with trimmed text', async () => {
      const sendRealtimeInput = vi.fn();
      await sendLiveTextInput({ sendRealtimeInput }, '  hello  ');
      expect(sendRealtimeInput).toHaveBeenCalledWith({ text: 'hello' });
    });

    it('skips empty text', async () => {
      const sendRealtimeInput = vi.fn();
      await sendLiveTextInput({ sendRealtimeInput }, '   ');
      expect(sendRealtimeInput).not.toHaveBeenCalled();
    });

    it('buildLiveTextRealtimeInputMessage uses realtimeInput.text', () => {
      expect(buildLiveTextRealtimeInputMessage(' hi ')).toEqual({
        realtimeInput: { text: 'hi' },
      });
    });
  });

  describe('P0-U03: sendLiveVideoInput wire shape', () => {
    it('calls sendRealtimeInput with JPEG video payload', async () => {
      const sendRealtimeInput = vi.fn();
      await sendLiveVideoInput({ sendRealtimeInput }, 'base64data');
      expect(sendRealtimeInput).toHaveBeenCalledWith({
        video: { data: 'base64data', mimeType: 'image/jpeg' },
      });
    });

    it('buildLiveVideoRealtimeInputMessage structure', () => {
      expect(buildLiveVideoRealtimeInputMessage('abc')).toEqual({
        realtimeInput: {
          video: { data: 'abc', mimeType: 'image/jpeg' },
        },
      });
    });
  });
});
