import { AllowlistMemSpaceResolver, StubMemSpaceResolver } from '@repo/lib/gentic/mem';
import type { MemSpaceResolver } from '@repo/lib/gentic/mem';

import type { AgentMemSpaceAllowlistEntry } from './agent-mem-spaces';

export function mapsFromSpaceEntries(entries: readonly AgentMemSpaceAllowlistEntry[]): {
  tenantExact: Map<string, Set<string>>;
  wildcardSpaces: Set<string> | null;
} {
  const tenantExact = new Map<string, Set<string>>();
  const wildcard = new Set<string>();

  for (const e of entries) {
    const isStar = e.tenantPattern.trim() === '*';
    const sink = isStar ? wildcard : (tenantExact.get(e.tenantPattern) ?? new Set<string>());
    for (const raw of e.spaceNames) {
      const s = raw.trim();
      if (s.length > 0) sink.add(s);
    }
    if (!isStar) {
      tenantExact.set(e.tenantPattern, sink as Set<string>);
    }
  }

  const wildcardSpaces = wildcard.size > 0 ? wildcard : null;
  return { tenantExact, wildcardSpaces };
}

export function buildMemSpaceResolverFromCms(opts: {
  cmsEntries: readonly AgentMemSpaceAllowlistEntry[];
  enforceAllowlist: boolean;
}): MemSpaceResolver {
  if (!opts.enforceAllowlist) {
    return new StubMemSpaceResolver();
  }
  const { tenantExact, wildcardSpaces } = mapsFromSpaceEntries(opts.cmsEntries);
  return new AllowlistMemSpaceResolver(tenantExact, wildcardSpaces);
}
