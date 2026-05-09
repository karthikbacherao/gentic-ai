import { useEffect, useRef, useState } from 'react';

type VoiceState = {
  isRecording: boolean;
  error?: string;
};

export function useVoice() {
  const [state, setState] = useState<VoiceState>({ isRecording: false });
  const mediaStreamRef = useRef<MediaStream | null>(null);

  async function start() {
    try {
      // Placeholder for Google Live SDK. For now, just request mic to simulate.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      setState({ isRecording: true });
    } catch (e: any) {
      setState({ isRecording: false, error: e?.message || 'Microphone error' });
    }
  }

  function stop() {
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
    setState({ isRecording: false });
  }

  function toggle() {
    if (state.isRecording) stop(); else start();
  }

  return { ...state, start, stop, toggle };
}


