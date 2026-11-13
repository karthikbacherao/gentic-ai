import { createHash } from 'node:crypto';
import { blindIndexEmail, normalizeEmail } from './blind-index';
import { hasBlindIndexKey } from './keys';

/**
 * Pre-blind-index / no-key fallback used by SQL migration backfill:
 * sha256(lower(email)). Prefer HMAC when LAUNCHOS_DATA_BLIND_INDEX_KEY is set.
 */
export function legacyEmailHash(email: string): string {
  return createHash('sha256').update(normalizeEmail(email), 'utf8').digest('hex');
}

export function resolveEmailHash(email: string): string {
  if (hasBlindIndexKey()) return blindIndexEmail(email);
  return legacyEmailHash(email);
}

/** Candidate hashes to try when looking up a user during migration windows. */
export function emailHashLookupCandidates(email: string): string[] {
  const primary = resolveEmailHash(email);
  const legacy = legacyEmailHash(email);
  return primary === legacy ? [primary] : [primary, legacy];
}
