import { describe, expect, it } from 'vitest';

import { turnsFromLatencySamples } from './sample-helpers';

describe('turnsFromLatencySamples', () => {
  it('maps samples to turns', () => {
    const t = turnsFromLatencySamples([10, 20, 30]);
    expect(t).toHaveLength(3);
    expect(t[0].responseFirstByteMs).toBe(10);
    expect(t[2].turnEndToEndMs).toBe(30);
  });
});
