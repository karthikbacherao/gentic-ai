/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/loader-registry
 *
 * Loader plugin registry stub for native parsers (Phase 2+).
 */

import type { DocumentClass } from '@/lib/ingestion/document-classifier'

export type LoaderExtractInput = {
  buffer: Buffer
  fileName: string
  mimeType?: string | null
}

export type LoaderExtractResult = {
  representations: Array<{
    format: string
    content: string
    authoritativeForGraph: boolean
  }>
}

export interface DocumentLoader {
  readonly documentClass: DocumentClass
  quickExtract(input: LoaderExtractInput): Promise<LoaderExtractResult>
  nativeParse?(input: LoaderExtractInput): Promise<LoaderExtractResult>
}

const loaders = new Map<DocumentClass, DocumentLoader>()

/**
 * Registers a document loader for a class (Phase 2+ native parsers).
 *
 * @param loader - Loader implementation bound to one document class.
 */
export function registerDocumentLoader(loader: DocumentLoader): void {
  loaders.set(loader.documentClass, loader)
}

/**
 * Returns a registered loader when present.
 *
 * @param documentClass - Class key from the classifier.
 */
export function getDocumentLoader(
  documentClass: DocumentClass,
): DocumentLoader | undefined {
  return loaders.get(documentClass)
}
