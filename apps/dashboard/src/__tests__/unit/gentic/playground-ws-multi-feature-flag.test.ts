import { afterEach, describe, expect, it } from 'vitest';
import { isPlaygroundWsMultiEnabled } from '@/lib/gentic/playground/ws-multi-feature-flag';

describe('playground ws-multi feature flag (P4-U04)', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('P4-U04: is enabled by default via CMS', () => {
    process.env = { ...originalEnv };
    delete process.env.GENTIC_PLAYGROUND_WS_MULTI;
    delete process.env.NEXT_PUBLIC_GENTIC_PLAYGROUND_WS_MULTI;
    expect(isPlaygroundWsMultiEnabled()).toBe(true);
  });

  it('P4-U04: enables when GENTIC_PLAYGROUND_WS_MULTI=true', () => {
    process.env = { ...originalEnv, GENTIC_PLAYGROUND_WS_MULTI: 'true' };
    expect(isPlaygroundWsMultiEnabled()).toBe(true);
  });

  it('P4-U04: enables when NEXT_PUBLIC_GENTIC_PLAYGROUND_WS_MULTI=true', () => {
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_GENTIC_PLAYGROUND_WS_MULTI: 'true',
    };
    delete process.env.GENTIC_PLAYGROUND_WS_MULTI;
    expect(isPlaygroundWsMultiEnabled()).toBe(true);
  });
});

describe('playground preview routing (P4-U04)', () => {
  it('uses ws-multi path when feature flag is enabled', () => {
    expect(isPlaygroundWsMultiEnabled()).toBe(true);
  });
});
