import Redis from 'ioredis';
import { MemService, PermissiveMemPolicyGuard, StubMemSpaceResolver, createRedisMemRepository } from '@repo/lib/gentic/mem';

import { getWorkflowLlmProviderIfConfigured } from './workflow-llm-provider.js';

let redisClient: Redis | undefined;
let memService: MemService | undefined;

export function getRuntimeMemService(redisUrl: string): MemService {
  if (!redisClient) {
    redisClient = new Redis(redisUrl);
  }
  if (!memService) {
    const workflowLlmProvider = getWorkflowLlmProviderIfConfigured();
    memService = new MemService({
      repo: createRedisMemRepository(redisClient),
      policy: new PermissiveMemPolicyGuard(),
      spaces: new StubMemSpaceResolver(),
      workflowLlmProvider,
    });
  }
  return memService;
}
