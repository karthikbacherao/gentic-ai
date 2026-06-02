/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/ingest-transform-service
 *
 * Orchestrates I6 regex privacy transform and mapping-store persistence.
 */

import { db } from '@/lib/db'
import {
  deidentifyMarkdown,
  reidentifyText,
  type DeidMapping,
} from '@/lib/ingestion/deid-transform'
import {
  isLlmDeidAssistEnabled,
  mergeLlmDeidCandidates,
  proposeLlmDeidMappingCandidates,
} from '@/lib/ingestion/deid-llm-assist'
import { loadIngestTransformPolicy } from '@/lib/ingestion/ingest-transform-policy'
import type { z } from 'zod'
import type {
  reidentifyIngestTextSchema,
  runIngestTransformSchema,
} from '@/lib/ingestion/ingest-transform-schema'

export type RunIngestTransformInput = z.infer<typeof runIngestTransformSchema>
export type ReidentifyIngestTextInput = z.infer<typeof reidentifyIngestTextSchema>

/**
 * Runs I6 transform for one extraction row with idempotent persistence.
 *
 * @param input - Tenant scope plus extraction or ingest job reference.
 * @returns Transform row and mapping count metadata.
 *
 * Invariants:
 *
 * - Existing transform for `ingestExtractionId` is reused, not recalculated.
 * - Job payload `stage` updates to `transformed` while status stays RUNNING.
 * - Mapping rows remain tenant/user-scoped for re-identification controls.
 */
export async function runIngestTransform(input: RunIngestTransformInput) {
  const client = db as any
  const policy = await loadIngestTransformPolicy(input.tenantId, input.userId)

  const extraction = await resolveExtraction(input)
  if (!extraction) {
    throw new Error(`Ingest extraction not found for tenant ${input.tenantId}`)
  }

  const existing = await client.askbIngestTransform.findFirst({
    where: {
      tenantId: input.tenantId,
      ingestExtractionId: extraction.id,
    },
    include: { mappings: true },
  })
  if (existing) {
    return { transform: existing, created: false as const, reused: true as const }
  }

  const job = await resolveJob(input, extraction.ingestArtifactId)
  if (job) {
    await db.askbIngestJob.update({
      where: { id: job.id, tenantId: input.tenantId },
      data: {
        status: `RUNNING`,
        startedAt: job.startedAt ?? new Date(),
      },
    })
  }

  try {
    const deid = deidentifyMarkdown(extraction.markdown, policy.deidPatterns)
    let finalMarkdown = deid.transformedMarkdown
    let finalMappings = deid.mappings
    let llmAssistMode: `disabled` | `enabled_applied` | `enabled_no_candidates` |
      `enabled_failed` = `disabled`
    let llmAssistModel: string | null = null
    let llmAddedCount = 0

    if (isLlmDeidAssistEnabled(policy)) {
      const llmResult = await proposeLlmDeidMappingCandidates(
        extraction.markdown,
        deid.mappings,
      )
      llmAssistModel = llmResult.model

      if (llmResult.error) {
        llmAssistMode = `enabled_failed`
      } else if (llmResult.candidates.length === 0) {
        llmAssistMode = `enabled_no_candidates`
      } else {
        const merged = mergeLlmDeidCandidates(
          finalMarkdown,
          finalMappings,
          llmResult.candidates,
        )
        finalMarkdown = merged.transformedMarkdown
        finalMappings = merged.mappings
        llmAddedCount = merged.llmAddedCount
        llmAssistMode = llmAddedCount > 0
          ? `enabled_applied`
          : `enabled_no_candidates`
      }
    }

    const transform = await db.$transaction(async (tx: any) => {
      const createdTransform = await tx.askbIngestTransform.create({
        data: {
          tenantId: input.tenantId,
          userId: input.userId,
          ingestExtractionId: extraction.id,
          ingestArtifactId: extraction.ingestArtifactId,
          ingestJobId: job?.id,
          transformedMarkdown: finalMarkdown,
          redactionCount: finalMappings.length,
          mappingCount: finalMappings.length,
          metadata: {
            mode: `regex-pack-v1`,
            policySource: policy.source,
            llmAssistMode,
            llmAssistModel,
            llmAddedCount,
          },
        },
      })

      if (finalMappings.length > 0) {
        await tx.askbIngestDeidMapping.createMany({
          data: finalMappings.map((mapping) => ({
            tenantId: input.tenantId,
            userId: input.userId,
            ingestTransformId: createdTransform.id,
            token: mapping.token,
            kind: mapping.kind,
            originalValue: mapping.originalValue,
            metadata: {
              source: mapping.token.startsWith(`<PII_LLM_`)
                ? `llm_assist`
                : `regex`,
              entityUuid: mapping.entityUuid ?? null,
            },
          })),
        })
      }

      return tx.askbIngestTransform.findUniqueOrThrow({
        where: { id: createdTransform.id },
        include: { mappings: true },
      })
    })

    if (job) {
      const priorPayload = readJobPayload(job.payload)
      await db.askbIngestJob.update({
        where: { id: job.id, tenantId: input.tenantId },
        data: {
          status: `RUNNING`,
          payload: {
            ...priorPayload,
            stage: `transformed`,
            transformId: transform.id,
            redactionCount: transform.redactionCount,
            mappingCount: transform.mappingCount,
          },
        },
      })
    }

    return { transform, created: true as const, reused: false as const }
  } catch (error) {
    if (job) {
      const message =
        error instanceof Error ? error.message : `Transform failed`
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

/**
 * Performs re-identification for text using one persisted transform context.
 *
 * @param input - Tenant + transform id + text containing one or more tokens.
 * @returns Reidentified text and mapping count used in replacement.
 */
export async function reidentifyIngestText(input: ReidentifyIngestTextInput): Promise<{
  text: string
  mappingCount: number
}> {

  const policy = await loadIngestTransformPolicy(input.tenantId, input.userId)
  if (!policy.allowReidentify) {
    throw new Error(
      `Re-identification is disabled by tenant policy`,
    )
  }

  const client = db as any

  const transform = await client.askbIngestTransform.findFirst({
    where: {
      id: input.ingestTransformId,
      tenantId: input.tenantId,
    },
    include: { mappings: true },
  })
  if (!transform) {
    throw new Error(`Ingest transform not found for tenant ${input.tenantId}`)
  }

  const mappings: DeidMapping[] = transform.mappings.map((row: any) => ({
    token: row.token,
    kind: row.kind as DeidMapping[`kind`],
    originalValue: row.originalValue,
    entityUuid:
      row.metadata && typeof row.metadata === `object` &&
      typeof row.metadata.entityUuid === `string`
        ? row.metadata.entityUuid
        : undefined,
  }))

  return {
    text: reidentifyText(input.text, mappings),
    mappingCount: mappings.length,
  }
}

async function resolveExtraction(
  input: RunIngestTransformInput,
) {
  if (input.ingestExtractionId) {
    return db.askbIngestExtraction.findFirst({
      where: {
        id: input.ingestExtractionId,
        tenantId: input.tenantId,
      },
    })
  }

  if (!input.ingestJobId) {
    return null
  }

  const job = await db.askbIngestJob.findFirst({
    where: { id: input.ingestJobId, tenantId: input.tenantId },
    select: { payload: true, ingestArtifactId: true },
  })
  if (!job?.ingestArtifactId) {
    return null
  }

  const payload = readJobPayload(job.payload)
  if (typeof payload.extractionId === `string`) {
    const byPayload = await db.askbIngestExtraction.findFirst({
      where: {
        id: payload.extractionId,
        tenantId: input.tenantId,
        ingestArtifactId: job.ingestArtifactId,
      },
    })
    if (byPayload) {
      return byPayload
    }
  }

  return db.askbIngestExtraction.findFirst({
    where: {
      tenantId: input.tenantId,
      ingestArtifactId: job.ingestArtifactId,
    },
    orderBy: { createdAt: `desc` },
  })
}

async function resolveJob(
  input: RunIngestTransformInput,
  ingestArtifactId: string,
) {
  if (input.ingestJobId) {
    return db.askbIngestJob.findFirst({
      where: {
        id: input.ingestJobId,
        tenantId: input.tenantId,
        ingestArtifactId,
      },
    })
  }

  return db.askbIngestJob.findFirst({
    where: {
      tenantId: input.tenantId,
      ingestArtifactId,
      jobType: `INGEST_FILE`,
    },
    orderBy: { createdAt: `desc` },
  })
}

function readJobPayload(payload: unknown): Record<string, unknown> {
  if (payload && typeof payload === `object` && !Array.isArray(payload)) {
    return payload as Record<string, unknown>
  }
  return {}
}
