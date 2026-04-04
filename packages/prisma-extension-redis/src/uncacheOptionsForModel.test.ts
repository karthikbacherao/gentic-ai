import { describe, expect, it } from 'vitest';
import { uncacheOptionsForModel } from './uncacheOptionsForModel';

describe('uncacheOptionsForModel', () => {
  it('throws when model is not in REDIS_SKIP_INVALIDATION', () => {
    expect(() =>
      uncacheOptionsForModel({}, { model: 'AskbWebsite', id: 'x' })
    ).toThrow(/not in REDIS_SKIP_INVALIDATION/);
  });

  it('returns {} when prisma lacks getAutoKey/getKey', () => {
    expect(uncacheOptionsForModel({}, { model: 'AskbAgent', id: 'a1' })).toEqual({});
  });

  it('builds uncache for AskbAgent with getAutoKey + getKey', () => {
    let n = 0;
    const prisma = {
      getAutoKey: () => `auto:${n++}`,
      getKey: () => 'manual:1',
    };
    const out = uncacheOptionsForModel(prisma, { model: 'AskbAgent', id: 'agent-x' });
    expect(out).toEqual({
      uncache: {
        uncacheKeys: ['auto:0', 'manual:1'],
        hasPattern: false,
      },
    });
  });
});
