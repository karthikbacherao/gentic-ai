/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * GAP-07: askable-native passes server systemPrompt into useGeminiLiveNative buildContext.
 */

import { render } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';

const useGeminiLiveNativeMock = vi.fn();

vi.mock('@/lib/hooks/useGeminiLiveNative', () => ({
  useGeminiLiveNative: (options: unknown) => useGeminiLiveNativeMock(options),
}));

vi.mock('@/lib/hooks/useGeminiLiveVoice', () => ({
  useGeminiLiveVoice: () => ({
    isRecording: false,
    start: vi.fn(),
    stop: vi.fn(),
  }),
}));

vi.mock('@/lib/utils/logger', () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

import { AskableNativeWidgetComponent } from '@/widget/askable-native';
import { NATIVE_AUDIO_WIDGET_GREETING_TEXT } from '@/lib/gemini-live/native-audio-live';

const defaultHookReturn = {
  status: 'idle' as const,
  error: null,
  connect: vi.fn(),
  close: vi.fn(),
  sendRealtimeMedia: vi.fn(),
  sendAudioStreamEnd: vi.fn(),
  resumeAudio: vi.fn(),
  sendInitialPrompt: vi.fn(),
  stopAllPlayback: vi.fn(),
  isSpeaking: false,
};

describe('AskableNativeWidgetComponent (GAP-07)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useGeminiLiveNativeMock.mockReturnValue(defaultHookReturn);
  });

  it('passes buildContext that returns systemPrompt from the widget session', () => {
    render(
      <AskableNativeWidgetComponent
        language="en"
        apiKey="ephemeral-token"
        systemPrompt="TENANT_SYSTEM_PROMPT_FROM_SERVER"
      />,
    );

    expect(useGeminiLiveNativeMock).toHaveBeenCalled();
    const options = useGeminiLiveNativeMock.mock.calls[0][0] as {
      buildContext?: (lang?: string) => string;
      initialGreetingText?: string;
      apiKey?: string;
    };

    expect(options.apiKey).toBe('ephemeral-token');
    expect(options.initialGreetingText).toBe(NATIVE_AUDIO_WIDGET_GREETING_TEXT);
    expect(options.buildContext).toBeTypeOf('function');
    expect(options.buildContext?.('en')).toBe('TENANT_SYSTEM_PROMPT_FROM_SERVER');
  });

  it('omits buildContext when systemPrompt is not provided', () => {
    render(<AskableNativeWidgetComponent language="en" apiKey="token" />);

    const options = useGeminiLiveNativeMock.mock.calls[0][0] as {
      buildContext?: (lang?: string) => string;
    };
    expect(options.buildContext).toBeUndefined();
  });
});
