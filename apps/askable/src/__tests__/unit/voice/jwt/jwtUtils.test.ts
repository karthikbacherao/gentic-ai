import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { generateWebSocketToken, verifyWebSocketToken, extractTokenFromRequest } from '@/lib/jwt';

describe('WebSocket JWT utilities (UT-VP-001/002/003)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv, JWT_SECRET: 'test-secret' };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('generates and verifies a token with expected claims (UT-VP-001)', () => {
    const token = generateWebSocketToken('session-123', 'site-abc', 'fingerprint-xyz');
    const decoded = verifyWebSocketToken(token);

    expect(decoded).not.toBeNull();
    expect(decoded!.sessionId).toBe('session-123');
    expect(decoded!.siteId).toBe('site-abc');
    expect(decoded!.fingerprint).toMatch(/^[A-Za-z0-9+/=]{10,}$/); // base64-like hash
  });

  it('returns null for invalid token (UT-VP-002)', () => {
    const decoded = verifyWebSocketToken('not-a-valid-token');
    expect(decoded).toBeNull();
  });

  it('extracts token from URL query and Authorization header (UT-VP-003)', () => {
    const urlWithToken = 'https://example.com/ws?sessionId=1&token=my-token-123';
    expect(extractTokenFromRequest(urlWithToken)).toBe('my-token-123');

    const urlObj = new URL('https://example.com/ws?sessionId=1');
    const headers = { authorization: 'Bearer header-token-456' };
    expect(extractTokenFromRequest(urlObj, headers)).toBe('header-token-456');
  });
});

