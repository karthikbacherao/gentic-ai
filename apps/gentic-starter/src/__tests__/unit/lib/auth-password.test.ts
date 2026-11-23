import { describe, expect, it } from 'vitest';
import {
  hashPassword,
  hashPasswordWithBufferSaltFootgun,
  verifyPassword,
} from '@/lib/auth/password';

describe('password hashing', () => {
  it('verifies a matching password and rejects a wrong one', () => {
    const stored = hashPassword('demo-password');
    expect(verifyPassword('demo-password', stored)).toBe(true);
    expect(verifyPassword('other-password', stored)).toBe(false);
  });

  it('rejects the Buffer-salt scrypt footgun agents sometimes ship', () => {
    const broken = hashPasswordWithBufferSaltFootgun('demo-password');
    // Looks like salt:hash hex, but was hashed with a Buffer salt.
    expect(broken).toMatch(/^[0-9a-f]+:[0-9a-f]+$/i);
    expect(verifyPassword('demo-password', broken)).toBe(false);
  });
});
