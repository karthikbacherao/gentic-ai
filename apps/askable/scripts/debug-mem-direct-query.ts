import path from 'node:path';
import { config } from 'dotenv';

config({ path: path.join(__dirname, '..', '.env.development'), override: true });

async function main() {
  const Redis = (await import('ioredis')).default;
  const {
    MemService,
    PermissiveMemPolicyGuard,
    StubMemSpaceResolver,
    createRedisMemRepository,
    runMemSessionInitQuery,
  } = await import('@repo/lib/gentic/mem');

  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) throw new Error('REDIS_URL unset');

  const redis = new Redis(redisUrl, { maxRetriesPerRequest: 2, connectTimeout: 8000 });
  const service = new MemService({
    repo: createRedisMemRepository(redis as never),
    policy: new PermissiveMemPolicyGuard(),
    spaces: new StubMemSpaceResolver(),
  });
  const ctx = { tenantId: 'askable', actorType: 'external_api' as const, scopes: ['mem:*'] };

  const { keyedRetrieval, PermissiveMemPolicyGuard: Policy, StubMemSpaceResolver: Spaces } =
    await import('@repo/lib/gentic/mem');
  const repo = createRedisMemRepository(redis as never);
  const keyed = await keyedRetrieval(repo, new PermissiveMemPolicyGuard(), new StubMemSpaceResolver(), {
    tenantId: 'askable',
    userId: 'eepnhr',
    spaceName: 'conversation:summary',
    limit: 10,
    rankWeights: { relevance: 0, reinforcement: 0, quality: 0, recency: 0.6, suppressionPenalty: 1 },
  });
  console.log('keyedRetrieval direct:', keyed.nodes.length, 'suppressedSkips:', keyed.explainability.suppressedSkips);

  const raw = await service.query(ctx, {
    mode: 'keyed',
    userId: 'eepnhr',
    spaceName: 'conversation:summary',
    limit: 10,
    rankWeights: { relevance: 0, reinforcement: 0, quality: 0 },
  });
  console.log('query result:', JSON.stringify({
    keys: Object.keys((raw as object) ?? {}),
    nodeCount: (raw as { nodes?: unknown[] })?.nodes?.length ?? -1,
    explainability: (raw as { explainability?: unknown })?.explainability,
  }));

  const init = await runMemSessionInitQuery(service, ctx, { userId: 'eepnhr', maxTokens: 1200 });
  console.log('init:', init.planJson.nodeCounts, 'summaries', init.longTerm.conversationSummaries.length);

  const { memNodeSchema } = await import('@repo/lib/gentic/mem');
  const ids = await redis.zrevrange('agentmem:v1:zspace:askable:eepnhr:conversation:summary', 0, 3);
  console.log('zset ids:', ids.length);
  for (const id of ids) {
    const raw = await redis.get(`agentmem:v1:n:askable:${id}`);
    const json = JSON.parse(raw ?? 'null');
    const parsed = memNodeSchema.safeParse(json);
    console.log(id.slice(0, 8), 'schema valid:', parsed.success);
    if (!parsed.success) {
      console.log('  issues:', parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).slice(0, 5));
    }
  }

  const listed = await repo.listNodesInSpace(
    { tenantId: 'askable', userId: 'eepnhr', spaceName: 'conversation:summary' },
    { limit: 10 },
  );
  console.log('repo.listNodesInSpace count:', listed.length);

  await redis.quit();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
