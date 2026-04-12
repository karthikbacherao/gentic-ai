/**
 * Helpers for sending conference dial-in PINs via Twilio TwiML <Play digits="..."/>.
 * Twilio: w = 0.5s pause, W = 1s pause between DTMF tones.
 * @see https://www.twilio.com/docs/voice/twiml/play#digits
 */

/** Seconds to wait after callee answers (IVR greeting / "enter your PIN") before any DTMF. */
export const CONFERENCE_PIN_INITIAL_PAUSE_SEC = 4;

/** Brief pause after DTMF so the bridge can process before media stream starts. */
export const CONFERENCE_PIN_POST_DTMF_PAUSE_SEC = 2;

const MAX_PIN_LENGTH = 32;

/**
 * Strips spaces/dashes and keeps only digits, * and # (common for conference endings).
 */
export function normalizeConferencePinInput(raw: string): string | null {
  const compact = raw.replace(/[\s-]/g, '').trim();
  if (!compact) return null;
  const digits = compact
    .split('')
    .filter((c) => /[0-9*#]/.test(c))
    .join('');
  if (!digits) return null;
  return digits.length > MAX_PIN_LENGTH ? digits.slice(0, MAX_PIN_LENGTH) : digits;
}

/**
 * Inserts half-second pauses between each DTMF symbol so picky IVRs register each key.
 */
export function buildConferencePinPlayDigits(normalizedPin: string): string {
  return normalizedPin.split('').join('w');
}
