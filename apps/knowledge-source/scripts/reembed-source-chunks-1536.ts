/**
 * Re-embed AskbSourceChunk rows at the canonical vector dimension (default 1536)
 * using the configured embedding provider/model, then sync embeddingVector for HNSW.
 *
 * Usage (from apps/knowledge-source):
 *   EMBEDDING_PROVIDER=google GOOGLE_EMBEDDING_OUTPUT_DIMENSIONALITY=1536 \
 *   npm run reembed:1536 -- --tenantId dev-tenant
 *
 * Uses Google (gemini-embedding-2) by default. Accepts GOOGLE_AI_API_KEY,
 * GOOGLE_API_KEY, or GEMINI_API_KEY.
 *
 * Options:
 *   --tenantId <id>     Only this tenant (default: all tenants)
 *   --batch-size <n>    Chunks per embed API batch (default: 8)
 *   --limit <n>         Max chunks to process (default: unlimited)
 *   --force             Re-embed even when cardinality already matches target dim
 *   --dry-run           Count candidates only; no API or DB writes
 *   --target-dim <n>    Output dimension (default: 1536; sets env for Gemini embed)
 *
 * Requires DATABASE_URL (or DIRECT_URL via Prisma) and embedding API keys.
 */

import { db } from '@/lib/db'
import { syncEmbeddingVectorsForChunkIds } from '@/lib/retrieval/sync-embedding-vector'
import {
  DEFAULT_KNOWLEDGE_CHUNK_VECTOR_DIM,
  PGVECTOR_HNSW_MAX_DIM,
} from '@/lib/retrieval/source-chunk-vector-config'
import {
  createEmbeddingsBatch,
  getCurrentEmbeddingProvider,
  getCurrentGoogleEmbeddingModel,
} from '@/lib/services/embeddings'

type ChunkRow = {
  id: string
  tenantId: string
  content: string
  embedding: number[]
  provider: string | null
  sourceDocument: { fileName: string }
}

type EmbeddingProviderChoice = `google` | `openai`

type CliOptions = {
  tenantId?: string
  batchSize: number
  limit?: number
  force: boolean
  dryRun: boolean
  targetDim: number
  provider: EmbeddingProviderChoice
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = {
    batchSize: 8,
    force: false,
    dryRun: false,
    targetDim: DEFAULT_KNOWLEDGE_CHUNK_VECTOR_DIM,
    provider: `google`,
  }

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === `--force`) {
      opts.force = true
      continue
    }
    if (arg === `--dry-run`) {
      opts.dryRun = true
      continue
    }
    if (arg === `--tenantId` || arg === `--tenant-id`) {
      opts.tenantId = argv[i + 1]
      i += 1
      continue
    }
    if (arg === `--batch-size`) {
      opts.batchSize = Number.parseInt(argv[i + 1] ?? ``, 10)
      i += 1
      continue
    }
    if (arg === `--limit`) {
      opts.limit = Number.parseInt(argv[i + 1] ?? ``, 10)
      i += 1
      continue
    }
    if (arg === `--target-dim`) {
      opts.targetDim = Number.parseInt(argv[i + 1] ?? ``, 10)
      i += 1
      continue
    }
    if (arg === `--provider`) {
      const value = (argv[i + 1] ?? ``).toLowerCase()
      if (value !== `google` && value !== `openai`) {
        throw new Error(`--provider must be "google" or "openai"`)
      }
      opts.provider = value
      i += 1
      continue
    }
    if (arg === `--help` || arg === `-h`) {
      console.log(`See script header for usage.`)
      process.exit(0)
    }
    throw new Error(`Unknown argument: ${arg}`)
  }

  if (!Number.isFinite(opts.batchSize) || opts.batchSize < 1) {
    throw new Error(`--batch-size must be a positive integer`)
  }
  if (
    !Number.isFinite(opts.targetDim) ||
    opts.targetDim < 2 ||
    opts.targetDim > PGVECTOR_HNSW_MAX_DIM
  ) {
    throw new Error(
      `--target-dim must be between 2 and ${PGVECTOR_HNSW_MAX_DIM} (pgvector HNSW limit)`,
    )
  }

  return opts
}

function applyTargetDimEnv(targetDim: number): void {
  process.env.KNOWLEDGE_CHUNK_VECTOR_DIM = String(targetDim)
  process.env.GOOGLE_EMBEDDING_OUTPUT_DIMENSIONALITY = String(targetDim)
}

/**
 * Forces Google for this script and maps common API key env aliases.
 */
function applyEmbeddingProviderEnv(provider: EmbeddingProviderChoice): void {
  process.env.EMBEDDING_PROVIDER = provider

  if (provider !== `google`) {
    return
  }

  if (!process.env.GOOGLE_AI_API_KEY?.trim()) {
    const fallback =
      process.env.GOOGLE_API_KEY?.trim() ||
      process.env.GEMINI_API_KEY?.trim() ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()
    if (fallback) {
      process.env.GOOGLE_AI_API_KEY = fallback
    }
  }

  if (!process.env.GOOGLE_AI_API_KEY?.trim() && !process.env.GOOGLE_GENAI_USE_VERTEXAI) {
    throw new Error(
      `Google embedding provider requires GOOGLE_AI_API_KEY, GOOGLE_API_KEY, or GEMINI_API_KEY`,
    )
  }
}

async function loadCandidateChunks(
  opts: CliOptions,
): Promise<ChunkRow[]> {
  const client = db as any
  const rows = (await client.askbSourceChunk.findMany({
    where: opts.tenantId ? { tenantId: opts.tenantId } : undefined,
    include: {
      sourceDocument: {
        select: { fileName: true },
      },
    },
    orderBy: { id: `asc` },
  })) as ChunkRow[]

  return rows.filter((row) => {
    if (opts.force) {
      return true
    }
    return row.embedding.length !== opts.targetDim
  })
}

async function reembedBatch(
  batch: ChunkRow[],
  targetDim: number,
): Promise<void> {
  const embeddings = await createEmbeddingsBatch(
    batch.map((row) => row.content),
    {
      role: `document`,
      titles: batch.map((row) => row.sourceDocument.fileName),
    },
  )

  const provider = getCurrentEmbeddingProvider()

  for (let index = 0; index < batch.length; index += 1) {
    const row = batch[index]
    const result = embeddings[index]
    if (!row || !result?.embedding?.length) {
      throw new Error(`Missing embedding for chunk ${row?.id ?? index}`)
    }
    if (result.embedding.length !== targetDim) {
      throw new Error(
        `Chunk ${row.id}: expected ${targetDim} dims, got ${result.embedding.length}. ` +
          `Set GOOGLE_EMBEDDING_OUTPUT_DIMENSIONALITY=${targetDim} and retry.`,
      )
    }

    await (db as any).askbSourceChunk.update({
      where: { id: row.id },
      data: {
        embedding: result.embedding,
        provider,
        updatedAt: new Date(),
      },
    })
  }

  await syncEmbeddingVectorsForChunkIds(
    db as any,
    batch.map((row) => row.id),
    targetDim,
  )
}

async function main(): Promise<void> {
  const opts = parseArgs(process.argv.slice(2))
  applyEmbeddingProviderEnv(opts.provider)
  applyTargetDimEnv(opts.targetDim)

  console.log(`Re-embed source chunks`)
  console.log(`  provider: ${opts.provider}`)
  console.log(`  targetDim: ${opts.targetDim}`)
  console.log(`  tenantId: ${opts.tenantId ?? `(all)`}`)
  console.log(`  batchSize: ${opts.batchSize}`)
  console.log(`  force: ${opts.force}`)
  console.log(`  dryRun: ${opts.dryRun}`)

  const candidates = await loadCandidateChunks(opts)
  const toProcess =
    opts.limit && opts.limit > 0
      ? candidates.slice(0, opts.limit)
      : candidates

  const dimCounts = new Map<number, number>()
  for (const row of candidates) {
    const dim = row.embedding.length
    dimCounts.set(dim, (dimCounts.get(dim) ?? 0) + 1)
  }
  console.log(`  candidates: ${toProcess.length} / ${candidates.length} total`)
  console.log(
    `  current dims: ${[...dimCounts.entries()]
      .map(([dim, count]) => `${dim}=${count}`)
      .join(`, `) || `(none)`}`,
  )

  if (toProcess.length === 0) {
    console.log(`Nothing to do.`)
    return
  }

  if (opts.dryRun) {
    console.log(`Dry run complete — no embeddings updated.`)
    return
  }

  const provider = getCurrentEmbeddingProvider()
  const googleModel = getCurrentGoogleEmbeddingModel()
  console.log(`  provider: ${provider}${googleModel ? ` (${googleModel})` : ``}`)

  let processed = 0
  let failed = 0
  const started = Date.now()

  for (let offset = 0; offset < toProcess.length; offset += opts.batchSize) {
    const batch = toProcess.slice(offset, offset + opts.batchSize)
    const batchNo = Math.floor(offset / opts.batchSize) + 1
    const batchTotal = Math.ceil(toProcess.length / opts.batchSize)

    try {
      const batchStarted = Date.now()
      await reembedBatch(batch, opts.targetDim)
      processed += batch.length
      console.log(
        `  batch ${batchNo}/${batchTotal}: updated ${batch.length} chunks in ${Date.now() - batchStarted}ms ` +
          `(${processed}/${toProcess.length})`,
      )
    } catch (error) {
      failed += batch.length
      console.error(
        `  batch ${batchNo}/${batchTotal}: FAILED`,
        error instanceof Error ? error.message : error,
      )
    }
  }

  const elapsed = Date.now() - started
  console.log(
    `Done in ${elapsed}ms — processed=${processed} failed=${failed} targetDim=${opts.targetDim}`,
  )

  if (failed > 0) {
    process.exit(1)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
