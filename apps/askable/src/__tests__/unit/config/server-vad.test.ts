import { describe, expect, it } from 'vitest';
import { resolveServerVadEnabled } from '@/lib/config/server-vad';

describe('resolveServerVadEnabled', () => {
  it('enables server VAD by default when no setting is provided', () => {
    expect(resolveServerVadEnabled({}, undefined)).toBe(true);
  });

  it('uses the environment default when agent configuration is absent', () => {
    expect(resolveServerVadEnabled({}, 'false')).toBe(false);
    expect(resolveServerVadEnabled({}, 'true')).toBe(true);
  });

  it('allows explicit agent configuration to override the environment default', () => {
    expect(resolveServerVadEnabled({ serverVadEnabled: false }, 'true')).toBe(false);
    expect(resolveServerVadEnabled({ serverVadEnabled: true }, 'false')).toBe(true);
  });

  it('supports legacy aliases while preferring the canonical setting', () => {
    expect(resolveServerVadEnabled({ serverVADEnabled: false })).toBe(false);
    expect(resolveServerVadEnabled({ serverVad: false })).toBe(false);
    expect(
      resolveServerVadEnabled({
        serverVadEnabled: true,
        serverVADEnabled: false,
        serverVad: false,
      }),
    ).toBe(true);
  });
});
