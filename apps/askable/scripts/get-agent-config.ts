/**
 * Fetch and print agent config for a siteId (e.g. askable-homepage).
 * Run from apps/askable:
 *   npx tsx scripts/get-agent-config.ts [siteId]
 * Default siteId: askable-homepage
 */

import path from 'path';
import { config } from 'dotenv';

config({ path: path.join(__dirname, '..', '.env') });
config({ path: path.join(__dirname, '..', '.env.local') });
config({ path: path.join(__dirname, '..', '.env.development') });

const siteId = process.argv[2] || 'askable-homepage';

async function main() {
  const { default: prisma } = await import('@repo/database');
  const { getAgentConfigBySiteId } = await import('../src/lib/db/agentConfig');

  console.log('--- Raw DB row (AskbAgent) ---');
  const agent = await prisma.askbAgent.findUnique({
    where: { id: siteId },
    select: { id: true, tenantId: true, userId: true, name: true, type: true, status: true, configuration: true },
  });
  if (!agent) {
    console.log('No agent found for id:', siteId);
    const byTenant = await prisma.askbAgent.findMany({
      where: { tenantId: siteId, status: 'active' },
      take: 1,
      select: { id: true, tenantId: true, name: true, configuration: true },
    });
    if (byTenant.length) {
      console.log('Found by tenantId:', byTenant[0].id);
      console.log(JSON.stringify({ configuration: byTenant[0].configuration }, null, 2));
    }
    return;
  }
  console.log(JSON.stringify(agent, null, 2));

  console.log('\n--- Resolved agent config (getAgentConfigBySiteId) ---');
  const config = await getAgentConfigBySiteId(siteId);
  if (!config) {
    console.log('getAgentConfigBySiteId returned null');
    return;
  }
  // Redact long/system fields for readability
  const { systemPrompt, ...rest } = config;
  console.log(JSON.stringify({
    ...rest,
    systemPromptLength: systemPrompt?.length ?? 0,
    systemPromptPreview: systemPrompt?.slice(0, 120) + (systemPrompt && systemPrompt.length > 120 ? '...' : ''),
  }, null, 2));

  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
