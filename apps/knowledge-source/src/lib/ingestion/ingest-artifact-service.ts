import { db } from '@/lib/db'
import {
  buildContentRef,
  hashContent,
  nextArtifactVersion,
} from '@/lib/ingestion/content-hash'
import { uploadIngestBlob, getIngestStorageBucket } from '@/lib/ingestion/blob-storage'
import { resolveKnowledgeCollectionId } from '@/lib/ingestion/collection-resolver'
import {
  buildFileIngestIdempotencyKey,
  createIngestJob,
} from '@/lib/ingestion/ingest-job-repository'
import { randomUUID } from 'node:crypto'

export type StoreUploadedFileInput = {
  tenantId: string
  userId: string
  fileName: string
  mimeType?: string
  buffer: Buffer
  knowledgeCollectionId?: string
  collectionKey?: string
  collectionName?: string
}

export async function storeUploadedFile(input: StoreUploadedFileInput) {
  const contentHash = hashContent(input.buffer)
  const knowledgeCollectionId = await resolveKnowledgeCollectionId({
    tenantId: input.tenantId,
    userId: input.userId,
    knowledgeCollectionId: input.knowledgeCollectionId,
    collectionKey: input.collectionKey,
    collectionName: input.collectionName,
  })

  const latest = await db.askbIngestArtifact.findFirst({
    where: { tenantId: input.tenantId, contentHash },
    orderBy: { version: 'desc' },
    select: { id: true, version: true },
  })

  const { version, supersedesId } = nextArtifactVersion(latest)
  const contentRef = buildContentRef({
    tenantId: input.tenantId,
    contentHash,
    version,
    fileName: input.fileName,
  })

  const { bucket } = await uploadIngestBlob({
    contentRef,
    body: input.buffer,
    mimeType: input.mimeType,
  })

  const recordId = `file:${contentHash}`

  const sourceBinding = await db.askbSourceBinding.upsert({
    where: {
      askb_source_binding_tenant_source_record: {
        tenantId: input.tenantId,
        sourceType: 'FILE_UPLOAD',
        recordId,
      },
    },
    update: {
      userId: input.userId,
      knowledgeCollectionId,
      sourceId: contentRef,
      status: 'active',
      lastSyncedAt: new Date(),
    },
    create: {
      tenantId: input.tenantId,
      userId: input.userId,
      sourceType: 'FILE_UPLOAD',
      recordId,
      sourceId: contentRef,
      knowledgeCollectionId,
      syncMode: 'manual',
      status: 'active',
      lastSyncedAt: new Date(),
    },
  })

  const artifact = await db.askbIngestArtifact.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      knowledgeCollectionId,
      sourceBindingId: sourceBinding.id,
      contentRef,
      contentHash,
      fileName: input.fileName,
      mimeType: input.mimeType,
      sizeBytes: input.buffer.length,
      version,
      supersedesId,
      metadata: {
        bucket,
        storageProvider: 'supabase',
      },
    },
  })

  const correlationId = randomUUID()
  const idempotencyKey = buildFileIngestIdempotencyKey(input.tenantId, contentHash)
  const { job: ingestJob } = await createIngestJob({
    tenantId: input.tenantId,
    userId: input.userId,
    jobType: 'INGEST_FILE',
    correlationId,
    idempotencyKey,
    sourceBindingId: sourceBinding.id,
    ingestArtifactId: artifact.id,
    payload: {
      contentHash,
      contentRef,
      version,
    },
  })

  return {
    artifact,
    sourceBinding,
    ingestJob,
    contentRef: `${bucket}/${contentRef}`,
    contentHash,
    version,
    supersedesId,
    correlationId,
  }
}
