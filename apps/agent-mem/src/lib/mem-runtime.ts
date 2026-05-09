import {
  PermissiveMemPolicyGuard,
  type MemGraphRepository,
  type MemPolicyGuard,
  type MemSpaceResolver,
} from '@repo/lib/gentic/mem';
import { AGENT_MEM_SPACES_V1 } from '@/cms/agent-mem-spaces';
import { buildMemSpaceResolverFromCms } from '@/cms/build-mem-space-resolver';

import { parseAgentMemEnv } from './env';
import { getRedis } from './redis';
import { createRedisMemRepository } from './redis-mem-repository';

function spacesForProcessEnv(): MemSpaceResolver {
  const env = parseAgentMemEnv();
  return buildMemSpaceResolverFromCms({
    cmsEntries: AGENT_MEM_SPACES_V1.entries,
    enforceAllowlist: env.enforceSpaceAllowlist,
  });
}

let repo: MemGraphRepository | undefined;
let policyInstance: MemPolicyGuard | undefined;
let spacesInstance: MemSpaceResolver | undefined;

export function getMemRuntime(): {
  repo: MemGraphRepository;
  policy: MemPolicyGuard;
  spaces: MemSpaceResolver;
} {
  if (!repo) {
    repo = createRedisMemRepository(getRedis());
  }
  if (!policyInstance) {
    policyInstance = new PermissiveMemPolicyGuard();
  }
  if (!spacesInstance) {
    spacesInstance = spacesForProcessEnv();
  }
  return { repo, policy: policyInstance, spaces: spacesInstance };
}
