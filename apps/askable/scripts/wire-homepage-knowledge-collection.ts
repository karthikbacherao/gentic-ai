/**
 * Wire askable-homepage agent to the askable.gentic.in knowledge collection.
 *
 * Usage (from apps/askable):
 *   npx tsx scripts/wire-homepage-knowledge-collection.ts
 */
import path from 'node:path';
import { config } from 'dotenv';
import prisma from '@repo/database';
import { uncacheOptionsForModel } from '@repo/prisma-extension-redis';

config({ path: path.join(__dirname, '..', '.env.development'), override: true });

const AGENT_ID = 'askable-homepage';
const TENANT_ID = 'askable';
const KNOWLEDGE_COLLECTION_ID = 'cmq51qrd200005ruhlg8wuao1';
const KNOWLEDGE_GRAPH_USER_ID = 'askable-system';

async function main() {
  const agent = await prisma.askbAgent.findUnique({
    where: { id: AGENT_ID },
    select: { configuration: true },
  });
  if (!agent) {
    throw new Error(`Agent ${AGENT_ID} not found`);
  }

  const configuration = {
    ...((agent.configuration as Record<string, unknown> | null) ?? {}),
    knowledgeCollectionId: KNOWLEDGE_COLLECTION_ID,
    knowledgeGraphTenantId: TENANT_ID,
    knowledgeGraphUserId: KNOWLEDGE_GRAPH_USER_ID,
  };

  await prisma.askbAgent.update({
    where: { id: AGENT_ID },
    data: {
      configuration,
      updatedAt: new Date(),
    },
    ...uncacheOptionsForModel(prisma, { model: 'AskbAgent', id: AGENT_ID }),
  });

  const backfill = await prisma.askbSourceDocument.updateMany({
    where: {
      tenantId: TENANT_ID,
      knowledgeCollectionId: null,
    },
    data: {
      knowledgeCollectionId: KNOWLEDGE_COLLECTION_ID,
    },
  });

  console.log(`Updated ${AGENT_ID} configuration:`);
  console.log(`  knowledgeCollectionId: ${KNOWLEDGE_COLLECTION_ID}`);
  console.log(`  knowledgeGraphTenantId: ${TENANT_ID}`);
  console.log(`  knowledgeGraphUserId: ${KNOWLEDGE_GRAPH_USER_ID}`);
  console.log(`Backfilled knowledgeCollectionId on ${backfill.count} source document(s).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
