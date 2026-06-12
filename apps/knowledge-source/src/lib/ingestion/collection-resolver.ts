import { db } from '@/lib/db'
import { resolveMaxPages } from '@/lib/ingestion/crawl-config'
import type { z } from 'zod'
import type { createSourceBindingSchema } from '@/lib/ingestion/source-binding-schema'

type CollectionInput = Pick<
  z.infer<typeof createSourceBindingSchema>,
  'tenantId' | 'userId' | 'knowledgeCollectionId' | 'collectionKey' | 'collectionName' | 'crawlMode' | 'maxPages'
>

/** Reads the collection already linked on a source binding (e.g. after binding upsert). */
export async function resolveKnowledgeCollectionIdFromBinding(
  sourceBindingId: string,
): Promise<string | null> {
  const binding = await db.askbSourceBinding.findUnique({
    where: { id: sourceBindingId },
    select: { knowledgeCollectionId: true },
  })
  return binding?.knowledgeCollectionId ?? null
}

export async function resolveKnowledgeCollectionId(
  input: CollectionInput
): Promise<string> {
  if (input.knowledgeCollectionId) {
    return input.knowledgeCollectionId
  }

  const collectionKey = input.collectionKey || 'default'
  const collectionName = input.collectionName || 'Default Knowledge Collection'
  const crawlMode = input.crawlMode || 'BASIC'
  const maxPages = resolveMaxPages(crawlMode, input.maxPages)

  const collection = await db.askbKnowledgeCollection.upsert({
    where: {
      tenantId_key: {
        tenantId: input.tenantId,
        key: collectionKey,
      },
    },
    update: {
      name: collectionName,
      userId: input.userId,
      isDefault: collectionKey === 'default',
      crawlMode,
      maxPages,
    },
    create: {
      tenantId: input.tenantId,
      userId: input.userId,
      key: collectionKey,
      name: collectionName,
      isDefault: collectionKey === 'default',
      crawlMode,
      maxPages,
    },
    select: { id: true },
  })

  return collection.id
}
