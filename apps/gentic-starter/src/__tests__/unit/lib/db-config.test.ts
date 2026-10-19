import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDbMode } from '@/lib/db/config';

describe('getDbMode platform selection', () => {
  const env = process.env;

  beforeEach(() => {
    process.env = { ...env };
    delete process.env.STARTER_DB_MODE;
    delete process.env.DATABASE_URL;
    delete process.env.GENTIC_PLATFORM_BASE_URL;
    delete process.env.GENTIC_PLATFORM_ACCESS_TOKEN;
  });

  afterEach(() => {
    process.env = env;
  });

  it('selects platform when token and base URL are set', () => {
    process.env.GENTIC_PLATFORM_BASE_URL = 'https://askable.test';
    process.env.GENTIC_PLATFORM_ACCESS_TOKEN = 'gpt_test';
    expect(getDbMode()).toBe('platform');
  });

  it('honors explicit STARTER_DB_MODE=platform', () => {
    process.env.STARTER_DB_MODE = 'platform';
    expect(getDbMode()).toBe('platform');
  });

  it('prefers explicit memory over platform env vars', () => {
    process.env.STARTER_DB_MODE = 'memory';
    process.env.GENTIC_PLATFORM_BASE_URL = 'https://askable.test';
    process.env.GENTIC_PLATFORM_ACCESS_TOKEN = 'gpt_test';
    expect(getDbMode()).toBe('memory');
  });
});
