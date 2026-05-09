import Redis from 'ioredis';
import { MemService, PermissiveMemPolicyGuard, StubMemSpaceResolver, createRedisMemRepository } from '@repo/lib/gentic/mem';

let redisClient: Redis | undefined;
let memService: MemService | undefined;

export function getRuntimeMemService(redisUrl: string): MemService {
  if (!redisClient) {
    redisClient = new Redis(redisUrl);
  }
  if (!memService) {
    memService = new MemService({
      repo: createRedisMemRepository(redisClient),
      policy: new PermissiveMemPolicyGuard(),
      spaces: new StubMemSpaceResolver(),
    });
  }
  return memService;
}
