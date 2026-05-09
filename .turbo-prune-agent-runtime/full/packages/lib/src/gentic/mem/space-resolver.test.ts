import { describe, expect, it } from 'vitest';
import {
  AllowlistMemSpaceResolver,
  MemSpaceError,
  StubMemSpaceResolver,
} from './space-resolver';

describe('AllowlistMemSpaceResolver', () => {
  const r = new AllowlistMemSpaceResolver(
    new Map([['tenant-a', new Set(['s1'])]]),
    new Set(['fallback'])
  );

  it('uses tenant-specific set when present', () => {
    r.assertSpaceAllowed('s1', 'tenant-a', {});
    expect(() => r.assertSpaceAllowed('fallback', 'tenant-a', {})).toThrow(MemSpaceError);
  });

  it('falls back to wildcard when tenant absent', () => {
    r.assertSpaceAllowed('fallback', 'tenant-other', {});
    expect(() => r.assertSpaceAllowed('s1', 'tenant-other', {})).toThrow(MemSpaceError);
  });
});

describe('StubMemSpaceResolver', () => {
  it('allows any space name', () => {
    expect(() =>
      new StubMemSpaceResolver().assertSpaceAllowed('anything', 'tenant', {})
    ).not.toThrow();
  });
});
