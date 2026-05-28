/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/ingestion/ingest-page-artifact
 *
 * Materialize scraped page markdown as an ingest artifact (I3).
 */

import { db } from '@/lib/db'
import {
  buildContentRef,
  hashContent,
  nextArtifactVersion,
} from '@/lib/ingestion/content-hash'
import { uploadIngestBlob, getIngestStorageBucket } from '@/lib/ingestion/blob-storage'
import { scrapePageToMarkdown } from '@/lib/ingestion/page-scrape'

export type MaterializePageArtifactInput = {
  tenantId: string
  userId: string
  pageUrl: string
  canonicalUrl: string
  knowledgeCollectionId?: string | null
  sourceBindingId?: string | null
  parentJobId?: string | null
  markdown?: string
}

/**
 * Scrapes (if needed) and stores page content as `AskbIngestArtifact`.
 */
export async function materializePageIngestArtifact(
  input: MaterializePageArtifactInput,
) {
  const markdown = input.markdown ?? (await scrapePageToMarkdown(input.pageUrl))
  if (!markdown || markdown.trim().length < 32) {
    throw new Error(`Insufficient content scraped from ${input.pageUrl}`)
  }

  const buffer = Buffer.from(markdown, `utf8`)
  const contentHash = hashContent(buffer)
  const fileName = fileNameFromUrl(input.canonicalUrl)

  const latest = await db.askbIngestArtifact.findFirst({
    where: { tenantId: input.tenantId, contentHash },
    orderBy: { version: `desc` },
    select: { id: true, version: true },
  })

  const { version, supersedesId } = nextArtifactVersion(latest)
  const contentRef = buildContentRef({
    tenantId: input.tenantId,
    contentHash,
    version,
    fileName,
  })

  const { bucket } = await uploadIngestBlob({
    contentRef,
    body: buffer,
    mimeType: `text/markdown`,
  })

  const artifact = await db.askbIngestArtifact.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      knowledgeCollectionId: input.knowledgeCollectionId,
      sourceBindingId: input.sourceBindingId,
      contentRef,
      contentHash,
      fileName,
      mimeType: `text/markdown`,
      sizeBytes: buffer.length,
      version,
      supersedesId,
      status: `stored`,
      metadata: {
        bucket,
        sourceUrl: input.pageUrl,
        canonicalUrl: input.canonicalUrl,
        parentJobId: input.parentJobId,
        ingestKind: `page`,
      },
    },
  })

  return { artifact, markdown }
}

function fileNameFromUrl(canonicalUrl: string): string {
  try {
    const u = new URL(canonicalUrl)
    const path = u.pathname.replace(/\/+$/, ``) || `index`
    const slug = path.split(`/`).filter(Boolean).join(`-`) || `index`
    return `${slug}.md`
  } catch {
    return `page.md`
  }
}
