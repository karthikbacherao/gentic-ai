/**
 * P1: sync `AskbSourceChunk.embedding` float[] → `embeddingVector` pgvector column.
 */

import { Prisma } from '@repo/database/client'
import {
  resolveKnowledgeChunkVectorDim,
} from '@/lib/retrieval/source-chunk-vector-config'

/**
 * Populates `embeddingVector` for chunk rows whose embedding length matches the
 * canonical vector dimension.
 */
export async function syncEmbeddingVectorsForChunkIds(
  client: { $executeRaw: (...args: unknown[]) => Promise<unknown> },
  chunkIds: string[],
  dimension: number = resolveKnowledgeChunkVectorDim(),
): Promise<number> {
  if (chunkIds.length === 0 || dimension < 2) {
    return 0
  }

  const idFragments = chunkIds.map((id) => Prisma.sql`${id}`)
  const result = await client.$executeRaw(Prisma.sql`
    UPDATE "AskbSourceChunk" AS c
    SET "embeddingVector" = (
      '[' || array_to_string(c.embedding, ',') || ']'
    )::vector(${Prisma.raw(String(dimension))})
    WHERE c.id IN (${Prisma.join(idFragments)})
      AND cardinality(c.embedding) = ${dimension}
  `)

  return typeof result === `number` ? result : Number(result)
}
