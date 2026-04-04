import { PrismaClient } from '../generated/client';
import {
  extendPrismaWithRedisCache,
  getRedisUrlForPrisma,
  isRedisCacheEnabled,
} from '@repo/prisma-extension-redis';
import { buildPrismaLogOptions, registerSlowQueryListener } from './prisma-slow-query';
//import { withAccelerate } from '@prisma/extension-accelerate'

//import { PrismaNeon } from '@prisma/adapter-neon'
//import { Pool } from '@neondatabase/serverless'
//const neon = new Pool({ connectionString: process.env.DIRECT_URL })
//const adapter = new PrismaNeon(neon)

function createBaseClient(): PrismaClient {
  return new PrismaClient({
    log: buildPrismaLogOptions(),
  });
}

function applyRedisCacheIfEnabled(client: PrismaClient): PrismaClient {
  if (!isRedisCacheEnabled()) {
    return client;
  }
  const url = getRedisUrlForPrisma();
  if (!url) {
    return client;
  }
  return extendPrismaWithRedisCache(client, url) as unknown as PrismaClient;
}

let prisma: PrismaClient;

if (process.env.NODE_ENV === 'production') {
  prisma = applyRedisCacheIfEnabled(createBaseClient());
} else {
  let globalWithPrisma = global as typeof globalThis & {
    prisma: PrismaClient;
  };
  if (!globalWithPrisma.prisma) {
    globalWithPrisma.prisma = applyRedisCacheIfEnabled(createBaseClient());
  }
  prisma = globalWithPrisma.prisma;
}

registerSlowQueryListener(prisma);

export default prisma;
