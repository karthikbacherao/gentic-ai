import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '@/lib/auth/password';

describe('password hashing', () => {
  it('verifies a matching password and rejects a wrong one', () => {
    const stored = hashPassword('demo-password');
    expect(verifyPassword('demo-password', stored)).toBe(true);
    expect(verifyPassword('other-password', stored)).toBe(false);
  });
});
