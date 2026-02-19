/**
 * Secure messaging layer: server → widget non-voice intents.
 *
 * Only these intents are sent by the server. The widget must only act on
 * known intent types and payloads (allowlist). Payloads are typed and validated.
 * URLs in display-url intents must be validated against an allowlist before sending.
 */

const isDev =
  typeof process !== 'undefined' &&
  typeof process.env !== 'undefined' &&
  process.env.NODE_ENV === 'development';

/** Allowed action labels for display-url (user-facing button text). */
export const DISPLAY_URL_ACTION_LABELS = {
  open_link: 'Open link',
  view_product: 'View product',
  view_cart: 'View cart',
  add_to_cart: 'Add to cart',
  begin_checkout: 'Begin checkout',
} as const;

export type DisplayUrlActionKey = keyof typeof DISPLAY_URL_ACTION_LABELS;

export interface DisplayUrlPayload {
  url: string;
  actionLabel: string;
}

export interface DisplayUrlIntentMessage {
  type: 'intent';
  intent: 'display-url';
  payload: DisplayUrlPayload;
}

/** Build the client message object for display-url. Caller must JSON.stringify before sending. */
export function buildDisplayUrlIntent(url: string, actionLabel: string): DisplayUrlIntentMessage {
  return {
    type: 'intent',
    intent: 'display-url',
    payload: {
      url: String(url).trim(),
      actionLabel: String(actionLabel).trim() || DISPLAY_URL_ACTION_LABELS.open_link,
    },
  };
}

/**
 * Validate that a URL is allowed for display-url intent.
 * - Scheme must be https (or http only in development).
 * - Origin must be in allowedOrigins (e.g. agent's shopifyUrl origin).
 */
export function isUrlAllowedForIntent(url: string, allowedOrigins: string[]): boolean {
  if (!url || typeof url !== 'string' || allowedOrigins.length === 0) return false;
  try {
    const parsed = new URL(url.trim());
    const scheme = parsed.protocol.replace(/:$/, '').toLowerCase();
    if (scheme !== 'https' && !(isDev && scheme === 'http')) return false;
    const origin = parsed.origin;
    const normalized = allowedOrigins.map((o) => {
      try {
        return new URL(o).origin;
      } catch {
        return o;
      }
    });
    return normalized.some((o) => origin === o);
  } catch {
    return false;
  }
}

/**
 * Return a safe domain string for logging (no path, query, or tokens).
 */
export function getSafeUrlDomainForLog(url: string): string {
  if (!url || typeof url !== 'string') return '(invalid)';
  try {
    const parsed = new URL(url.trim());
    return parsed.hostname || '(no-host)';
  } catch {
    return '(invalid)';
  }
}

export interface GetDisplayUrlIntentOptions {
  /** If provided, intent is returned only when payload URL is in this allowlist (origins). */
  allowedOrigins?: string[];
}

/**
 * From e-commerce tool response, derive zero or one display-url intent.
 * Returns null if no URL should be shown or if URL fails allowlist validation.
 */
export function getDisplayUrlIntentFromToolResponse(
  toolName: string,
  response: { success?: boolean; [key: string]: unknown },
  options?: GetDisplayUrlIntentOptions
): DisplayUrlIntentMessage | null {
  if (!response || response.success !== true) return null;

  let candidate: DisplayUrlIntentMessage | null = null;

  if (toolName === 'add_to_cart') {
    const formUrl = response.formUrl as string | undefined;
    const cartUrl = response.cartUrl as string | undefined;
    const checkoutUrl = response.checkoutUrl as string | undefined;
    if (formUrl) {
      candidate = buildDisplayUrlIntent(formUrl, DISPLAY_URL_ACTION_LABELS.add_to_cart);
    } else if (cartUrl) {
      candidate = buildDisplayUrlIntent(cartUrl, DISPLAY_URL_ACTION_LABELS.view_cart);
    } else if (checkoutUrl) {
      candidate = buildDisplayUrlIntent(checkoutUrl, DISPLAY_URL_ACTION_LABELS.begin_checkout);
    }
  } else if (toolName === 'begin_checkout') {
    const checkoutUrl = response.checkoutUrl as string | undefined;
    if (checkoutUrl) {
      candidate = buildDisplayUrlIntent(checkoutUrl, DISPLAY_URL_ACTION_LABELS.begin_checkout);
    }
  }

  if (!candidate) return null;
  if (options?.allowedOrigins?.length) {
    if (!isUrlAllowedForIntent(candidate.payload.url, options.allowedOrigins)) return null;
  }
  return candidate;
}
