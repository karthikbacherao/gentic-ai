import { describe, expect, it } from 'vitest';
import { sweepUniverseSignature } from './sweep-checkpoint-redis';

describe('sweepUniverseSignature', () => {
  it('is stable for sorted ids', () => {
    expect(sweepUniverseSignature(['a', 'b'])).toBe(sweepUniverseSignature(['a', 'b']));
  });

  it('detects length / bounds change', () => {
    const a = sweepUniverseSignature(['x', 'y']);
    const b = sweepUniverseSignature(['x', 'y', 'z']);
    expect(a).not.toBe(b);
  });
});
