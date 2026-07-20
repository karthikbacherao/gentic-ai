/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Live camera / screen-share capture for askable-ws-multi (Phase 3).
 */

export type LiveVideoSource = 'camera' | 'screen';

export function formatLiveVideoCaptureError(error: unknown, source: LiveVideoSource): string {
  const name = error instanceof DOMException ? error.name : '';
  const message = error instanceof Error ? error.message : String(error);

  if (name === 'NotAllowedError' || /permission denied/i.test(message)) {
    if (source === 'camera') {
      return 'Camera access was denied. Allow camera for this site in your browser, and check macOS System Settings → Privacy & Security → Camera.';
    }
    return 'Screen share was denied. Choose a window or screen in the browser prompt.';
  }
  if (name === 'NotFoundError') {
    return source === 'camera' ? 'No camera was found on this device.' : 'Screen capture is not available.';
  }
  if (name === 'NotReadableError') {
    return source === 'camera'
      ? 'Camera is in use by another app. Close other apps using the camera and try again.'
      : 'Screen capture failed. Try sharing a different window.';
  }
  if (name === 'OverconstrainedError') {
    return 'Camera does not support the requested resolution. Try another camera or browser.';
  }
  return message || 'Live video capture failed';
}

export const LIVE_VIDEO_MAX_FPS = 1;
export const LIVE_VIDEO_FRAME_INTERVAL_MS = 1000;
export const LIVE_VIDEO_JPEG_MAX_BYTES = 512 * 1024;
export const LIVE_VIDEO_JPEG_QUALITY = 0.72;
export const LIVE_VIDEO_CAPTURE_WIDTH = 640;
export const LIVE_VIDEO_CAPTURE_HEIGHT = 480;

export type EncodedVideoFrame = {
  mimeType: 'image/jpeg';
  data: string;
  sequence: number;
  timestampMs: number;
};

export type LiveVideoCaptureState = {
  activeSource: LiveVideoSource | null;
  stream: MediaStream | null;
  sequence: number;
};

/** Pure transition helper for mutual exclusion (P3-T07 / P3-U05). */
export function resolveLiveVideoSourceTransition(
  current: LiveVideoSource | null,
  next: LiveVideoSource,
): { shouldStopCurrent: boolean; nextSource: LiveVideoSource } {
  return {
    shouldStopCurrent: current !== null && current !== next,
    nextSource: next,
  };
}

export function estimateBase64Bytes(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

export function encodeVideoElementToJpeg(
  video: HTMLVideoElement,
  options: {
    width?: number;
    height?: number;
    quality?: number;
    maxBytes?: number;
  } = {},
): EncodedVideoFrame | null {
  if (video.videoWidth <= 0 || video.videoHeight <= 0) {
    return null;
  }
  const width = options.width ?? LIVE_VIDEO_CAPTURE_WIDTH;
  const height = options.height ?? LIVE_VIDEO_CAPTURE_HEIGHT;
  const quality = options.quality ?? LIVE_VIDEO_JPEG_QUALITY;
  const maxBytes = options.maxBytes ?? LIVE_VIDEO_JPEG_MAX_BYTES;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }
  ctx.drawImage(video, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const base64 = dataUrl.split(',')[1] || '';
  if (!base64 || estimateBase64Bytes(base64) > maxBytes) {
    return null;
  }
  return {
    mimeType: 'image/jpeg',
    data: base64,
    sequence: 0,
    timestampMs: Date.now(),
  };
}

export class LiveVideoCaptureController {
  private state: LiveVideoCaptureState = {
    activeSource: null,
    stream: null,
    sequence: 0,
  };

  getActiveSource(): LiveVideoSource | null {
    return this.state.activeSource;
  }

  async start(source: LiveVideoSource): Promise<MediaStream> {
    const transition = resolveLiveVideoSourceTransition(this.state.activeSource, source);
    if (transition.shouldStopCurrent) {
      this.stop();
    }

    const stream =
      source === 'camera'
        ? await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: LIVE_VIDEO_CAPTURE_WIDTH },
              height: { ideal: LIVE_VIDEO_CAPTURE_HEIGHT },
              facingMode: 'user',
            },
            audio: false,
          })
        : await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: false,
          });

    this.state = {
      activeSource: source,
      stream,
      sequence: 0,
    };
    return stream;
  }

  captureFrame(video: HTMLVideoElement): EncodedVideoFrame | null {
    const encoded = encodeVideoElementToJpeg(video);
    if (!encoded) {
      return null;
    }
    this.state.sequence += 1;
    return {
      ...encoded,
      sequence: this.state.sequence,
      timestampMs: Date.now(),
    };
  }

  stop(): void {
    this.state.stream?.getTracks().forEach((track) => track.stop());
    this.state = {
      activeSource: null,
      stream: null,
      sequence: 0,
    };
  }
}
