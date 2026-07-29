/**
 * Public HTTPS base for Twilio TwiML webhooks.
 *
 * Twilio fetches these URLs from the public internet — localhost / private URLs
 * are rejected (error 21205). Prefer an explicitly public base; never send
 * http://localhost to Twilio.
 */

const DEFAULT_PUBLIC_BASE = 'https://askable.gentic.in';

function sanitizeBase(raw: string | undefined): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().replace(/\/$/, '');
  if (!trimmed) return undefined;
  try {
    const u = new URL(trimmed);
    if (!u.protocol.startsWith('http')) return undefined;
    return trimmed;
  } catch {
    return undefined;
  }
}

/** True if Twilio cannot fetch this host (local / loopback / typical private LAN). */
export function isTwilioUnreachableBase(base: string): boolean {
  try {
    const host = new URL(base).hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '::1') {
      return true;
    }
    if (host.endsWith('.local')) return true;
    // Common private ranges (Twilio still can't reach them)
    if (/^10\./.test(host)) return true;
    if (/^192\.168\./.test(host)) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return true;
    return false;
  } catch {
    return true;
  }
}

/**
 * Resolve a base URL Twilio can GET/POST for TwiML.
 * Order: HANDOFF_PUBLIC_BASE_URL → TWILIO_TWIML_BASE_URL → NEXT_PUBLIC_TWILIO_API_URL
 * → ASKABLE_BASE_URL → NEXT_PUBLIC_APP_URL → NEXT_PUBLIC_API_URL → API_URL → askable.gentic.in
 * Localhost candidates are skipped.
 */
export function getAskablePublicBaseUrl(): string {
  const candidates = [
    process.env.HANDOFF_PUBLIC_BASE_URL,
    process.env.TWILIO_TWIML_BASE_URL,
    process.env.NEXT_PUBLIC_TWILIO_API_URL,
    process.env.ASKABLE_BASE_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NEXT_PUBLIC_API_URL,
    process.env.API_URL,
  ];

  for (const raw of candidates) {
    const base = sanitizeBase(raw);
    if (!base) continue;
    if (isTwilioUnreachableBase(base)) continue;
    // Prefer https for Twilio; allow http only for non-local public tunnels if someone uses http ngrok (rare)
    return base;
  }

  return DEFAULT_PUBLIC_BASE;
}

/** Same as getAskablePublicBaseUrl but returns why a candidate was skipped (for logging). */
export function resolveAskablePublicBaseUrlForTwilio(): {
  base: string;
  skippedLocalhost: boolean;
  source: 'env' | 'default';
} {
  const candidates: Array<{ name: string; value: string | undefined }> = [
    { name: 'HANDOFF_PUBLIC_BASE_URL', value: process.env.HANDOFF_PUBLIC_BASE_URL },
    { name: 'TWILIO_TWIML_BASE_URL', value: process.env.TWILIO_TWIML_BASE_URL },
    { name: 'NEXT_PUBLIC_TWILIO_API_URL', value: process.env.NEXT_PUBLIC_TWILIO_API_URL },
    { name: 'ASKABLE_BASE_URL', value: process.env.ASKABLE_BASE_URL },
    { name: 'NEXT_PUBLIC_APP_URL', value: process.env.NEXT_PUBLIC_APP_URL },
    { name: 'NEXT_PUBLIC_API_URL', value: process.env.NEXT_PUBLIC_API_URL },
    { name: 'API_URL', value: process.env.API_URL },
  ];

  let skippedLocalhost = false;
  for (const c of candidates) {
    const base = sanitizeBase(c.value);
    if (!base) continue;
    if (isTwilioUnreachableBase(base)) {
      skippedLocalhost = true;
      continue;
    }
    return { base, skippedLocalhost, source: 'env' };
  }
  return { base: DEFAULT_PUBLIC_BASE, skippedLocalhost, source: 'default' };
}
