/**
 * Debug Agent Mem session-init retrieval for a fingerprint/userId.
 *
 * Usage (from apps/askable):
 *   npx tsx scripts/debug-mem-session-context.ts [userId] [tenantId]
 */
import path from 'node:path';
import { config } from 'dotenv';

const quiet = { quiet: true as const };
[path.join(__dirname, '..', '.env'), path.join(__dirname, '..', '.env.local'), path.join(__dirname, '..', '.env.development')].forEach(
  (p) => config({ ...quiet, path: p, override: true }),
);

const userId = process.argv[2]?.trim() || 'eepnhr';
const tenantId = process.argv[3]?.trim() || 'askable';

function redisHost(url: string | undefined): string {
  if (!url?.trim()) return '(unset)';
  const m = url.match(/@([^/]+)/);
  return m?.[1] ?? url.slice(0, 40);
}

function countMemNodes(result: Awaited<ReturnType<typeof import('@repo/lib/gentic/mem').runMemSessionInitQuery>> | null) {
  if (!result) return { totalNodes: 0 };
  const plan = result.planJson?.nodeCounts ?? {};
  const totalNodes = Object.values(plan).reduce((a, b) => a + b, 0);
  return { totalNodes, nodeCounts: plan };
}

async function main() {
  console.log('--- env (hosts only) ---');
  console.log('AGENT_MEM_BASE_URL:', process.env.AGENT_MEM_BASE_URL?.trim() || '(unset)');
  console.log('ASKABLE_AGENT_MEM_REDIS_URL:', redisHost(process.env.ASKABLE_AGENT_MEM_REDIS_URL));
  console.log('AGENT_MEM_REDIS_URL:', redisHost(process.env.AGENT_MEM_REDIS_URL));
  console.log('REDIS_URL:', redisHost(process.env.REDIS_URL));
  console.log('AGENT_MEM_API_TOKEN:', process.env.AGENT_MEM_API_TOKEN?.trim() ? '(set)' : '(unset)');
  console.log('');
  console.log('--- query ---');
  console.log({ tenantId, userId, sessionId: `debug_${Date.now()}` });

  const { buildVoiceAgentMemPromptAppendix, sanitizeVoiceMemUserId, isVoiceAgentMemConfigured } =
    await import('../src/lib/voice-agent-mem');
  const { fetchMemSessionContext } = await import('../src/lib/user-section/mem-session-client');

  const memUserId = sanitizeVoiceMemUserId(userId);
  console.log('sanitized userId:', memUserId);
  console.log('isVoiceAgentMemConfigured:', isVoiceAgentMemConfigured());

  console.log('\n--- legacy appendix (buildVoiceAgentMemPromptAppendix) ---');
  try {
    const appendix = await buildVoiceAgentMemPromptAppendix(tenantId, userId);
    console.log('hasAppendix:', Boolean(appendix));
    console.log('appendixLength:', appendix?.length ?? 0);
    if (appendix) console.log(appendix.slice(0, 800) + (appendix.length > 800 ? '\n...(truncated)' : ''));
  } catch (e) {
    console.error('legacy failed:', e instanceof Error ? e.message : e);
  }

  console.log('\n--- direct MemService keyed query ---');
  try {
    const Redis = (await import('ioredis')).default;
    const {
      MemService,
      PermissiveMemPolicyGuard,
      StubMemSpaceResolver,
      createRedisMemRepository,
    } = await import('@repo/lib/gentic/mem');
    const redisUrl = process.env.ASKABLE_AGENT_MEM_REDIS_URL || process.env.REDIS_URL;
    if (!redisUrl) {
      console.log('no redis url');
    } else {
      const redis = new Redis(redisUrl, { maxRetriesPerRequest: 2, connectTimeout: 5000 });
      const service = new MemService({
        repo: createRedisMemRepository(redis as never),
        policy: new PermissiveMemPolicyGuard(),
        spaces: new StubMemSpaceResolver(),
      });
      const ctx = { tenantId, actorType: 'external_api' as const, scopes: ['mem:*'] };
      const raw = await service.query(ctx, {
        mode: 'keyed',
        userId: memUserId,
        spaceName: 'conversation:summary',
        limit: 10,
      });
      const nodes = (raw as { nodes?: unknown[] })?.nodes ?? [];
      console.log('raw keys:', raw && typeof raw === 'object' ? Object.keys(raw as object) : raw);
      console.log('keyed node count:', nodes.length);
      await redis.quit();
    }
  } catch (e) {
    console.error('direct query failed:', e instanceof Error ? e.message : e);
  }

  console.log('\n--- new session-init (fetchMemSessionContext) ---');
  try {
    const session = await fetchMemSessionContext({
      tenantId,
      userId: memUserId,
      sessionId: `debug_${Date.now()}`,
      agentId: 'askable-homepage',
      maxTokens: 1200,
    });
    const counts = countMemNodes(session);
    console.log('result:', session ? 'ok' : 'null');
    console.log('nodeCounts:', counts.nodeCounts ?? counts);
    console.log('longTerm.conversationSummaries:', session?.longTerm.conversationSummaries.length ?? 0);
    console.log('longTerm.stableFacts:', session?.longTerm.stableFacts.length ?? 0);
    console.log('shortTerm.sessionNotes:', session?.shortTerm.sessionNotes.length ?? 0);
    console.log('userSummary:', session?.longTerm.userSummary?.slice(0, 120) ?? '(none)');
  } catch (e) {
    console.error('session-init failed:', e instanceof Error ? e.message : e);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
