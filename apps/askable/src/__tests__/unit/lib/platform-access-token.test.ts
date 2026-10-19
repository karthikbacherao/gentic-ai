import { beforeEach, describe, expect, it } from 'vitest';
import {
  createPlatformAccessToken,
  resetPlatformAccessTokensForTests,
  resolvePlatformAccessToken,
  revokePlatformAccessToken,
} from '@/lib/platform/access-token';
import { requirePlatformService } from '@/lib/platform/auth';

describe('platform access tokens', () => {
  beforeEach(() => {
    resetPlatformAccessTokensForTests();
  });

  it('creates and resolves a tenant-scoped token', () => {
    const { accessToken } = createPlatformAccessToken({
      tenantId: 'askable-abc',
      schemaName: 'public',
      userId: 'user-1',
      services: ['login', 'db'],
    });

    expect(accessToken.startsWith('gpt_')).toBe(true);
    const context = resolvePlatformAccessToken(accessToken);
    expect(context).toMatchObject({
      tenantId: 'askable-abc',
      schemaName: 'public',
      userId: 'user-1',
      services: ['login', 'db'],
    });
  });

  it('rejects revoked tokens', () => {
    const { accessToken } = createPlatformAccessToken({
      tenantId: 'askable-abc',
      schemaName: 'public',
      userId: 'user-1',
      services: ['login'],
    });
    revokePlatformAccessToken(accessToken);
    expect(resolvePlatformAccessToken(accessToken)).toBeNull();
  });

  it('rejects tampered tokens', () => {
    const { accessToken } = createPlatformAccessToken({
      tenantId: 'askable-abc',
      schemaName: 'public',
      userId: 'user-1',
      services: ['db'],
    });
    const tampered = `${accessToken.slice(0, -4)}0000`;
    expect(resolvePlatformAccessToken(tampered)).toBeNull();
  });

  it('rejects legacy opaque gpt_ hex tokens', () => {
    expect(resolvePlatformAccessToken(`gpt_${'ab'.repeat(32)}`)).toBeNull();
  });

  it('checks enabled services on context', () => {
    const context = {
      tenantId: 'askable-abc',
      schemaName: 'public',
      userId: 'user-1',
      services: ['db'] as const,
      tokenId: 'test',
    };
    expect(requirePlatformService(context, 'db')).toBe(true);
    expect(requirePlatformService(context, 'memory')).toBe(false);
  });
});
