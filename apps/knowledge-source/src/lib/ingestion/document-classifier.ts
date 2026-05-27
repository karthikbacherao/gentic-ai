/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/document-classifier
 *
 * Rule-based document class inference from file name and MIME type.
 */

export const DOCUMENT_CLASSES = [
  `text`,
  `markdown`,
  `json`,
  `xml`,
  `html`,
  `pdf`,
  `tabular`,
  `binary`,
] as const

export type DocumentClass = (typeof DOCUMENT_CLASSES)[number]

const EXTENSION_CLASS: Record<string, DocumentClass> = {
  txt: `text`,
  text: `text`,
  md: `markdown`,
  markdown: `markdown`,
  json: `json`,
  xml: `xml`,
  html: `html`,
  htm: `html`,
  pdf: `pdf`,
  csv: `tabular`,
  tsv: `tabular`,
  xlsx: `tabular`,
  xls: `tabular`,
}

const MIME_CLASS: Record<string, DocumentClass> = {
  'text/plain': `text`,
  'text/markdown': `markdown`,
  'application/json': `json`,
  'application/xml': `xml`,
  'text/xml': `xml`,
  'text/html': `html`,
  'application/pdf': `pdf`,
  'text/csv': `tabular`,
  'application/vnd.ms-excel': `tabular`,
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': `tabular`,
}

/**
 * Classifies an ingest artifact for loader / profile routing.
 *
 * @param fileName - Original upload file name (extension used when present).
 * @param mimeType - Optional MIME from upload or storage metadata.
 * @returns Document class used by extraction profiles (Phase 1 rules only).
 *
 * Invariants:
 *
 * - Extension wins over MIME when both are present and disagree.
 * - Unknown types map to `binary` (quick-extract via Files API in Phase 1).
 */
export function classifyDocument(
  fileName: string,
  mimeType?: string | null,
): DocumentClass {

  const ext = fileName.split(`.`).pop()?.toLowerCase()
  if (ext && EXTENSION_CLASS[ext]) {
    return EXTENSION_CLASS[ext]
  }

  const normalizedMime = mimeType?.split(`;`)[0]?.trim().toLowerCase()
  if (normalizedMime && MIME_CLASS[normalizedMime]) {
    return MIME_CLASS[normalizedMime]
  }

  if (normalizedMime?.startsWith(`text/`)) {
    return `text`
  }

  return `binary`
}
