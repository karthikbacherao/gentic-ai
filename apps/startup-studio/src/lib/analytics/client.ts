'use client';

import { SESSION_STORAGE_KEY } from '@/lib/constants';
import type { EventPayload } from '@/lib/waitlist/schemas';

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') {
    return 'ssr';
  }

  try {
    const existing = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && existing.length >= 8) {
      return existing;
    }
    const next = createSessionId();
    window.localStorage.setItem(SESSION_STORAGE_KEY, next);
    return next;
  } catch {
    return createSessionId();
  }
}

export async function trackEvent(
  eventType: EventPayload['eventType'],
  eventName: string,
  properties?: Record<string, unknown>,
): Promise<void> {
  try {
    const sessionId = getOrCreateSessionId();
    const payload: EventPayload = {
      eventType,
      eventName,
      sessionId,
      path: typeof window !== 'undefined' ? window.location.pathname : '/',
      referrer: typeof document !== 'undefined' ? document.referrer || null : null,
      properties: properties ?? null,
    };

    await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // Analytics must never break the conversion funnel.
  }
}
