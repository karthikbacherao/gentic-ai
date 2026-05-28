/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/kaas/kaas-quality-gates
 *
 * K5 minimal quality gates — block publication on policy failure; metrics only.
 */

import {
  KNOWLEDGE_PUBLICATION_REQUIRED_PROCESSORS,
  type CollectionQualityGateResult,
  type DocumentQualityGateResult,
  type QualityGateCheck,
} from '@repo/lib/gentic/kg'

type DocumentInput = {
  id: string
  sourceChunks: Array<{ id: string }>
  ingestProcessorRuns: Array<{ processorKey: string; status: string }>
}

/**
 * Evaluates per-document gates (processors complete + min chunks).
 */
export function evaluateDocumentQualityGates(
  document: DocumentInput,
): DocumentQualityGateResult {
  const completedKeys = new Set(
    document.ingestProcessorRuns
      .filter((r) => r.status === `completed`)
      .map((r) => r.processorKey),
  )

  const missingProcessors = KNOWLEDGE_PUBLICATION_REQUIRED_PROCESSORS.filter(
    (key) => !completedKeys.has(key),
  )

  const processorCheck: QualityGateCheck = {
    gateId: `processors_complete`,
    passed: missingProcessors.length === 0,
    message:
      missingProcessors.length === 0
        ? `All required processors completed`
        : `Missing processors: ${missingProcessors.join(`, `)}`,
    metrics: {
      requiredCount: KNOWLEDGE_PUBLICATION_REQUIRED_PROCESSORS.length,
      completedCount:
        KNOWLEDGE_PUBLICATION_REQUIRED_PROCESSORS.length -
        missingProcessors.length,
      missingProcessors: missingProcessors.join(`,`),
    },
  }

  const chunkCount = document.sourceChunks.length
  const chunkCheck: QualityGateCheck = {
    gateId: `min_chunks`,
    passed: chunkCount > 0,
    message:
      chunkCount > 0
        ? `Document has ${chunkCount} chunks`
        : `Document has no source chunks`,
    metrics: { chunkCount },
  }

  const checks = [processorCheck, chunkCheck]
  return {
    sourceDocumentId: document.id,
    passed: checks.every((c) => c.passed),
    checks,
  }
}

/**
 * Evaluates collection-level gates for KaaS publication (K5).
 */
export function evaluateCollectionQualityGates(input: {
  sourceDocuments: DocumentInput[]
}): CollectionQualityGateResult {
  const documents = input.sourceDocuments.map(evaluateDocumentQualityGates)
  const documentsPassing = documents.filter((d) => d.passed).length
  const documentsFailing = documents.length - documentsPassing

  const collectionCheck: QualityGateCheck = {
    gateId: `collection_non_empty`,
    passed: input.sourceDocuments.length > 0,
    message:
      input.sourceDocuments.length > 0
        ? `Collection has ${input.sourceDocuments.length} source documents`
        : `Collection has no handed-off source documents`,
    metrics: { sourceDocumentCount: input.sourceDocuments.length },
  }

  const allDocsPass =
    input.sourceDocuments.length > 0 && documentsFailing === 0

  const checks: QualityGateCheck[] = [
    collectionCheck,
    {
      gateId: `processors_complete`,
      passed: allDocsPass,
      message: allDocsPass
        ? `All documents passed processor gates`
        : `${documentsFailing} document(s) failed processor gates`,
      metrics: { documentsPassing, documentsFailing },
    },
    {
      gateId: `min_chunks`,
      passed: documents.every((d) =>
        d.checks.find((c) => c.gateId === `min_chunks`)?.passed,
      ),
      message: `Chunk coverage across ${input.sourceDocuments.length} documents`,
      metrics: { documentsPassing, documentsFailing },
    },
  ]

  const passed =
    collectionCheck.passed && checks.every((c) => c.passed) && allDocsPass

  return {
    passed,
    checks,
    documents,
    metrics: {
      sourceDocumentCount: input.sourceDocuments.length,
      documentsPassing,
      documentsFailing,
    },
  }
}
