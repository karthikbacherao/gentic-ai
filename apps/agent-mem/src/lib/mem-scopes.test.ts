import { describe, expect, it } from 'vitest';
import {
  MEM_SCOPE,
  defaultMemScopes,
  parseMemAllowedScopes,
  scopesAfterDeploymentCeiling,
  scopesAllow,
} from './mem-scopes';

describe('mem-scopes', () => {
  it('parses comma list and trims', () => {
    expect([...parseMemAllowedScopes(' mem:read , mem:query ')]).toEqual(
      expect.arrayContaining(['mem:read', 'mem:query'])
    );
  });

  it('empty env string → wildcard', () => {
    expect([...parseMemAllowedScopes('   ')]).toEqual([MEM_SCOPE.WILDCARD]);
  });

  it('wildcard grants all concrete checks', () => {
    expect(scopesAllow(defaultMemScopes(), [MEM_SCOPE.DELETE_USER, MEM_SCOPE.SWEEP])).toBe(true);
  });

  it('subset must include every required scope', () => {
    const g = new Set([MEM_SCOPE.READ, MEM_SCOPE.QUERY]);
    expect(scopesAllow(g, [MEM_SCOPE.READ])).toBe(true);
    expect(scopesAllow(g, [MEM_SCOPE.WRITE])).toBe(false);
    expect(scopesAllow(g, [MEM_SCOPE.READ, MEM_SCOPE.QUERY])).toBe(true);
  });

  it('scopesAfterDeploymentCeiling: JWT wildcard inherits concrete ceiling only', () => {
    const ceiling = new Set([MEM_SCOPE.READ, MEM_SCOPE.QUERY]);
    const got = scopesAfterDeploymentCeiling(new Set([MEM_SCOPE.WILDCARD]), ceiling);
    expect(got && [...got].sort()).toEqual([MEM_SCOPE.READ, MEM_SCOPE.QUERY].sort());
  });

  it('scopesAfterDeploymentCeiling: narrower JWT survives under permissive ceiling', () => {
    const ceiling = new Set([MEM_SCOPE.WILDCARD]);
    const got = scopesAfterDeploymentCeiling(new Set([MEM_SCOPE.QUERY]), ceiling);
    expect(got?.has(MEM_SCOPE.QUERY)).toBe(true);
    expect(got?.size).toBe(1);
  });
});
