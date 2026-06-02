import { z } from 'zod'
import { crawlModeSchema } from '@/lib/ingestion/source-binding-schema'

export const startSiteCrawlSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  siteRootUrl: z.string().url(),
  crawlMode: crawlModeSchema,
  maxPages: z.number().int().positive().optional().nullable(),
  sourceBindingId: z.string().optional().nullable(),
  knowledgeCollectionId: z.string().optional().nullable(),
  startWm: z.boolean().optional(),
  /** When true (default), run discover + fan_out on knowledge-source after WM start. */
  autoAdvance: z.boolean().optional(),
})

export const advanceSiteCrawlSchema = z.object({
  tenantId: z.string().min(1),
})

export const crawlStatusQuerySchema = z.object({
  tenantId: z.string().min(1),
})
