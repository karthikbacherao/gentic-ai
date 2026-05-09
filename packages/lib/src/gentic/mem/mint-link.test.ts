import { describe, expect, it } from 'vitest';
import { mintMemLink } from './mint-link';

describe('mintMemLink', () => {
  it('binds tenant and timestamps', () => {
    const a = mintMemLink('tenant-1', {
      fromNodeId: 'aaaaaaaa-bbbb-4ccc-dddd-eeeeeeeeeeee',
      toNodeId: 'bbbbbbbb-cccc-4ddd-eeee-ffffffffffff',
      relationType: 'relates-to',
      weight: 0.75,
    });
    expect(a.tenantId).toBe('tenant-1');
    expect(a.createdAt).toMatch(/^\d{4}-/);
    expect(a.weight).toBe(0.75);
  });
});
