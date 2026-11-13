import { createHmac, createHash } from 'node:crypto';
import { getBlindIndexKey } from './keys';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** HMAC-SHA256 hex blind index for equality lookup (email, etc.). */
export function blindIndexEmail(email: string): string {
  const key = getBlindIndexKey();
  return createHmac('sha256', key).update(normalizeEmail(email), 'utf8').digest('hex');
}

/** One-way hash of session cookie token for at-rest storage. */
export function hashSessionToken(rawToken: string): string {
  return createHash('sha256').update(rawToken, 'utf8').digest('hex');
}
