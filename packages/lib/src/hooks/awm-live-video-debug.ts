/**
 * Opt-in debug logging for askable-ws-multi live video / screen share.
 *
 * Enabled in development, or in any environment when:
 *   localStorage.setItem('awmLiveVideoDebug', '1')
 */

export function isAwmLiveVideoDebugEnabled(): boolean {
  if (typeof process !== 'undefined' && process.env.NODE_ENV === 'development') {
    return true;
  }
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem('awmLiveVideoDebug') === '1';
  } catch {
    return false;
  }
}

export function awmLiveVideoDebug(message: string, data?: Record<string, unknown>): void {
  if (!isAwmLiveVideoDebugEnabled()) {
    return;
  }
  if (data && Object.keys(data).length > 0) {
    console.log(`[awm-live-video] ${message}`, data);
    return;
  }
  console.log(`[awm-live-video] ${message}`);
}
