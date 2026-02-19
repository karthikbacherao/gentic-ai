/**
 * Secure messaging layer: server → widget non-voice intents.
 *
 * Only these intents are sent by the server. The widget must only act on
 * known intent types and payloads (allowlist). Payloads are typed and validated.
 */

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
 * From e-commerce tool response, derive zero or one display-url intent.
 * Returns null if no URL should be shown.
 */
export function getDisplayUrlIntentFromToolResponse(
  toolName: string,
  response: { success?: boolean; [key: string]: unknown }
): DisplayUrlIntentMessage | null {
  if (!response || response.success !== true) return null;

  if (toolName === 'add_to_cart') {
    const formUrl = response.formUrl as string | undefined;
    const cartUrl = response.cartUrl as string | undefined;
    const checkoutUrl = response.checkoutUrl as string | undefined;
    if (formUrl) {
      return buildDisplayUrlIntent(formUrl, DISPLAY_URL_ACTION_LABELS.add_to_cart);
    }
    if (cartUrl) {
      return buildDisplayUrlIntent(cartUrl, DISPLAY_URL_ACTION_LABELS.view_cart);
    }
    if (checkoutUrl) {
      return buildDisplayUrlIntent(checkoutUrl, DISPLAY_URL_ACTION_LABELS.begin_checkout);
    }
    return null;
  }

  if (toolName === 'begin_checkout') {
    const checkoutUrl = response.checkoutUrl as string | undefined;
    if (checkoutUrl) {
      return buildDisplayUrlIntent(checkoutUrl, DISPLAY_URL_ACTION_LABELS.begin_checkout);
    }
    return null;
  }

  return null;
}
