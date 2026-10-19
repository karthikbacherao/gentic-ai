import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  isPlatformDatabaseConfigured,
  resetPlatformPrismaForTests,
  resolvePlatformDatabaseUrl,
  resolvePlatformDirectUrl,
  withPrismaPgBouncerParams,
} from '@/lib/platform/platform-prisma';

describe('platform prisma URLs', () => {
  const prev = {
    PLATFORM_DATABASE_URL: process.env.PLATFORM_DATABASE_URL,
    PLATFORM_DIRECT_URL: process.env.PLATFORM_DIRECT_URL,
    DATABASE_URL: process.env.DATABASE_URL,
    DIRECT_URL: process.env.DIRECT_URL,
  };

  beforeEach(() => {
    resetPlatformPrismaForTests();
    delete process.env.PLATFORM_DATABASE_URL;
    delete process.env.PLATFORM_DIRECT_URL;
    delete process.env.DATABASE_URL;
    delete process.env.DIRECT_URL;
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(prev)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    resetPlatformPrismaForTests();
  });

  it('prefers PLATFORM_DATABASE_URL for platform ops and adds pgbouncer params', () => {
    process.env.PLATFORM_DATABASE_URL = 'postgresql://platform/pool';
    process.env.PLATFORM_DIRECT_URL = 'postgresql://platform/direct';
    process.env.DATABASE_URL = 'postgresql://askable/prod';
    expect(resolvePlatformDatabaseUrl()).toBe(
      'postgresql://platform/pool?pgbouncer=true&connection_limit=1',
    );
    expect(resolvePlatformDirectUrl()).toBe('postgresql://platform/direct');
    expect(isPlatformDatabaseConfigured()).toBe(true);
  });

  it('falls back to Askable DATABASE_URL when PLATFORM_* unset', () => {
    process.env.DATABASE_URL = 'postgresql://askable/prod';
    process.env.DIRECT_URL = 'postgresql://askable/direct';
    expect(resolvePlatformDatabaseUrl()).toBe(
      'postgresql://askable/prod?pgbouncer=true&connection_limit=1',
    );
    expect(resolvePlatformDirectUrl()).toBe('postgresql://askable/direct');
    expect(isPlatformDatabaseConfigured()).toBe(false);
  });

  it('does not duplicate existing pgbouncer / connection_limit params', () => {
    expect(
      withPrismaPgBouncerParams(
        'postgresql://u:p@host:6543/db?pgbouncer=true&connection_limit=5',
      ),
    ).toBe('postgresql://u:p@host:6543/db?pgbouncer=true&connection_limit=5');
  });
});
