/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/ingest-extract-service
 *
 * Orchestrates classify → profile → quick-extract and persists extraction rows.
 */

import { db } from '@/lib/db'
import { downloadIngestBlob } from '@/lib/ingestion/blob-storage'
import { preparePageJobArtifact } from '@/lib/ingestion/page-pipeline'
import { classifyDocument } from '@/lib/ingestion/document-classifier'
import { getExtractionProfile } from '@/lib/ingestion/extraction-profiles'
import { quickExtractToMarkdown } from '@/lib/ingestion/gemini-quick-extract'
import {
  inlineTextToMarkdown,
  shouldUseInlineTextExtract,
} from '@/lib/ingestion/inline-text-extract'
import type { z } from 'zod'
import type { runIngestExtractSchema } from '@/lib/ingestion/ingest-extract-schema'

export type RunIngestExtractInput = z.infer<typeof runIngestExtractSchema>

/**
 * Runs Phase 1 extract for one artifact (idempotent per artifact id).
 *
 * @param input - Tenant scope plus artifact or job reference.
 * @returns Extraction row and classifier metadata.
 *
 * Invariants:
 *
 * - `tenantId` must match artifact and optional job rows.
 * - Existing extraction for `ingestArtifactId` is returned without re-run.
 * - Linked job moves to RUNNING during work; on success payload includes
 *   `stage: extracted` while status stays RUNNING for downstream I6–I7.
 */
export async function runIngestExtract(input: RunIngestExtractInput) {

  const artifact = await resolveArtifact(input)
  if (!artifact) {
    throw new Error(`Ingest artifact not found for tenant ${input.tenantId}`)
  }

  const existing = await db.askbIngestExtraction.findFirst({
    where: {
      tenantId: input.tenantId,
      ingestArtifactId: artifact.id,
    },
  })
  if (existing) {
    return { extraction: existing, created: false as const, reused: true as const }
  }

  const job = await resolveJob(input, artifact.id)
  if (job) {
    await db.askbIngestJob.update({
      where: { id: job.id, tenantId: input.tenantId },
      data: { status: `RUNNING`, startedAt: job.startedAt ?? new Date() },
    })
  }

  try {
    const buffer = await downloadIngestBlob(artifact.contentRef)
    const documentClass = classifyDocument(
      artifact.fileName,
      artifact.mimeType,
    )
    const profile = getExtractionProfile(documentClass)
    const mimeType = artifact.mimeType || `application/octet-stream`

    let markdown: string
    let geminiFileName: string | null = null
    let extractMethod: `inline` | `gemini_files_api`

    if (shouldUseInlineTextExtract(documentClass, buffer.length)) {
      markdown = inlineTextToMarkdown(buffer, documentClass, artifact.fileName)
      extractMethod = `inline`
    } else {
      const geminiResult = await quickExtractToMarkdown({
        buffer,
        fileName: artifact.fileName,
        mimeType,
      })
      markdown = geminiResult.markdown
      geminiFileName = geminiResult.geminiFileName
      extractMethod = `gemini_files_api`
    }

    const extraction = await db.askbIngestExtraction.create({
      data: {
        tenantId: input.tenantId,
        userId: input.userId,
        ingestArtifactId: artifact.id,
        ingestJobId: job?.id,
        documentClass,
        profileId: profile.profileId,
        markdown,
        geminiFileName,
        metadata: {
          extractMethod,
          strategy: profile.strategy,
          outputFormat: profile.outputFormat,
        },
      },
    })

    if (job) {
      const priorPayload =
        job.payload && typeof job.payload === `object` && !Array.isArray(job.payload)
          ? job.payload as Record<string, unknown>
          : {}

      await db.askbIngestJob.update({
        where: { id: job.id, tenantId: input.tenantId },
        data: {
          status: `RUNNING`,
          payload: {
            ...priorPayload,
            stage: `extracted`,
            extractionId: extraction.id,
            documentClass,
            profileId: profile.profileId,
          },
        },
      })
    }

    return { extraction, created: true as const, reused: false as const }
  } catch (error) {
    if (job) {
      const message =
        error instanceof Error ? error.message : `Extract failed`
      await db.askbIngestJob.update({
        where: { id: job.id, tenantId: input.tenantId },
        data: {
          status: `FAILED`,
          errorMessage: message.slice(0, 2048),
          completedAt: new Date(),
        },
      })
    }
    throw error
  }
}

async function resolveArtifact(input: RunIngestExtractInput) {
  if (input.ingestArtifactId) {
    return db.askbIngestArtifact.findFirst({
      where: {
        id: input.ingestArtifactId,
        tenantId: input.tenantId,
      },
    })
  }

  if (!input.ingestJobId) {
    return null
  }

  const job = await db.askbIngestJob.findFirst({
    where: { id: input.ingestJobId, tenantId: input.tenantId },
    select: { ingestArtifactId: true, jobType: true },
  })

  if (!job) {
    return null
  }

  if (!job.ingestArtifactId && job.jobType === `INGEST_PAGE`) {
    const prepared = await preparePageJobArtifact({
      tenantId: input.tenantId,
      ingestJobId: input.ingestJobId,
    })
    return db.askbIngestArtifact.findFirst({
      where: { id: prepared.artifactId, tenantId: input.tenantId },
    })
  }

  if (!job.ingestArtifactId) {
    return null
  }

  return db.askbIngestArtifact.findFirst({
    where: {
      id: job.ingestArtifactId,
      tenantId: input.tenantId,
    },
  })
}

async function resolveJob(
  input: RunIngestExtractInput,
  artifactId: string,
) {
  if (input.ingestJobId) {
    return db.askbIngestJob.findFirst({
      where: {
        id: input.ingestJobId,
        tenantId: input.tenantId,
        OR: [{ ingestArtifactId: artifactId }, { jobType: `INGEST_PAGE` }],
      },
    })
  }

  return db.askbIngestJob.findFirst({
    where: {
      tenantId: input.tenantId,
      ingestArtifactId: artifactId,
      jobType: { in: [`INGEST_FILE`, `INGEST_PAGE`] },
    },
    orderBy: { createdAt: `desc` },
  })
}
