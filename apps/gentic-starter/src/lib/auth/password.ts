import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Canonical password hash format for starter apps.
 *
 * IMPORTANT: salt MUST be a hex string when calling scryptSync. Agents sometimes
 * copy `const salt = randomBytes(16)` (Buffer), hash with the Buffer, then store
 * `salt.toString('hex')` — that looks like `${hex}:${hex}` but will never verify
 * with this helper. Always call `hashPassword` / `verifyPassword` instead.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

/** Reproduce the Buffer-salt footgun so tests can prove it fails verification. */
export function hashPasswordWithBufferSaltFootgun(password: string): string {
  const saltBuf = randomBytes(16);
  const hash = scryptSync(password, saltBuf, 64).toString('hex');
  return `${saltBuf.toString('hex')}:${hash}`;
}

export function createSessionToken(): string {
  return randomBytes(32).toString('hex');
}
