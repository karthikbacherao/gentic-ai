import { describe, expect, it } from 'vitest';
import { timingSafeEqualUtf8 } from './wm-system-class';

describe('wm-system-class', () => {
  it('timingSafeEqualUtf8 matches equal UTF-8 strings', () => {
    expect(timingSafeEqualUtf8('abc', 'abc')).toBe(true);
  });

  it('timingSafeEqualUtf8 rejects length mismatch', () => {
    expect(timingSafeEqualUtf8('a', 'ab')).toBe(false);
  });

  it('timingSafeEqualUtf8 rejects unequal strings of same length', () => {
    expect(timingSafeEqualUtf8('abc', 'abd')).toBe(false);
  });
});
