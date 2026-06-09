/**
 * List AskbKnowledgeSource rows for a tenant (dev DB lookup).
 *
 * Usage: npx tsx scripts/lookup-knowledge-sources.ts [tenantId]
 */
import path from 'node:path';
import { config } from 'dotenv';
import prisma from '@repo/database';

config({ path: path.join(__dirname, '..', '.env.development'), override: true });

const tenantId = process.argv[2]?.trim() || 'askable';

async function main() {
  const agent = await prisma.askbAgent.findUnique({
    where: { id: 'askable-homepage' },
    select: { id: true, knowledgeSourceIds: true },
  });
  console.log('askable-homepage agent:', agent);

  const sources = await prisma.askbKnowledgeSource.findMany({
    where: { tenantId },
    select: {
      id: true,
      name: true,
      type: true,
      status: true,
      source: true,
      metadata: true,
      createdAt: true,
    },
    orderBy: { updatedAt: 'desc' },
  });

  console.log(`\nAskbKnowledgeSource for tenant "${tenantId}" (${sources.length} rows):\n`);
  for (const s of sources) {
    const src = s.source as Record<string, unknown> | null;
    const url =
      (typeof src?.url === 'string' && src.url) ||
      (typeof src?.websiteUrl === 'string' && src.websiteUrl) ||
      (typeof src?.baseUrl === 'string' && src.baseUrl) ||
      '';
    console.log(`id: ${s.id}`);
    console.log(`  name: ${s.name}`);
    console.log(`  type: ${s.type}  status: ${s.status}`);
    if (url) console.log(`  url: ${url}`);
    console.log(`  source json keys: ${src ? Object.keys(src).join(', ') : '(none)'}`);
    console.log('');
  }

  const bindings = await prisma.askbSourceBinding.findMany({
    where: { tenantId },
    select: {
      id: true,
      recordId: true,
      canonicalUrl: true,
      sourceType: true,
      status: true,
      knowledgeCollectionId: true,
      knowledgeCollection: { select: { key: true, name: true } },
    },
    take: 30,
  });
  if (bindings.length > 0) {
    console.log('Source bindings:');
    for (const b of bindings) {
      console.log(
        `  ${b.canonicalUrl ?? b.recordId} (${b.sourceType}) → collection ${b.knowledgeCollection?.key} (${b.knowledgeCollectionId})`,
      );
    }
  }

  const collections = await prisma.askbKnowledgeCollection.findMany({
    where: { tenantId },
    select: { id: true, key: true, name: true, status: true },
  });
  console.log('\nCollections:');
  for (const c of collections) {
    console.log(`  ${c.id}  key=${c.key}  name=${c.name}  status=${c.status}`);
  }

  const genticBindings = await prisma.askbSourceBinding.findMany({
    where: {
      tenantId,
      OR: [
        { canonicalUrl: { contains: 'askable.gentic.in', mode: 'insensitive' } },
        { canonicalUrl: { contains: 'gentic.in', mode: 'insensitive' } },
        { recordId: { contains: 'askable', mode: 'insensitive' } },
      ],
    },
    select: {
      id: true,
      recordId: true,
      canonicalUrl: true,
      knowledgeCollectionId: true,
      status: true,
    },
  });
  console.log(`\nBindings matching askable/gentic.in (${genticBindings.length}):`);
  for (const b of genticBindings) {
    console.log(`  binding ${b.id}`);
    console.log(`    url: ${b.canonicalUrl}`);
    console.log(`    recordId: ${b.recordId}`);
    console.log(`    collectionId: ${b.knowledgeCollectionId}`);
  }

  const docCount = await prisma.askbSourceDocument.count({ where: { tenantId } });
  console.log(`\nAskbSourceDocument count for tenant: ${docCount}`);
  const sampleDocs = await prisma.askbSourceDocument.findMany({
    where: { tenantId },
    select: { id: true, fileName: true, knowledgeCollectionId: true },
    take: 5,
    orderBy: { updatedAt: 'desc' },
  });
  for (const d of sampleDocs) {
    console.log(`  doc ${d.id.slice(0, 12)}… file=${d.fileName} collection=${d.knowledgeCollectionId}`);
  }

  const websites = await prisma.askbWebsite.findMany({
    where: {
      OR: [
        { url: { contains: 'askable.gentic.in', mode: 'insensitive' } },
        { tenantId },
      ],
    },
    select: { id: true, tenantId: true, url: true, status: true, userId: true },
    orderBy: { updatedAt: 'desc' },
    take: 20,
  });
  console.log(`\nAskbWebsite (${websites.length}):`);
  for (const w of websites) {
    console.log(`  id=${w.id} tenant=${w.tenantId} url=${w.url} status=${w.status}`);
  }

  const legacySources = await prisma.askbKnowledgeSource.findMany({
    where: {
      OR: [
        { name: { contains: 'askable', mode: 'insensitive' } },
        { tenantId: { not: tenantId } },
      ],
    },
    select: { id: true, tenantId: true, name: true, type: true, status: true, source: true },
    take: 20,
    orderBy: { updatedAt: 'desc' },
  });
  if (legacySources.length > 0) {
    console.log('\nOther AskbKnowledgeSource rows (any tenant / askable name):');
    for (const s of legacySources) {
      const src = s.source as Record<string, unknown> | null;
      console.log(`  id=${s.id} tenant=${s.tenantId} name=${s.name} url=${src?.url ?? ''}`);
    }
  }

  const allTenants = await prisma.askbSourceBinding.findMany({
    where: {
      OR: [
        { canonicalUrl: { contains: 'askable.gentic.in', mode: 'insensitive' } },
      ],
    },
    select: { tenantId: true, canonicalUrl: true, recordId: true, knowledgeCollectionId: true },
    take: 10,
  });
  if (allTenants.length > 0) {
    console.log('\naskable.gentic.in bindings (any tenant):');
    for (const b of allTenants) {
      console.log(`  tenant=${b.tenantId} url=${b.canonicalUrl} collection=${b.knowledgeCollectionId}`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
