import { z } from 'zod'

export const sourceTypeSchema = z.enum(['FILE_UPLOAD', 'WEBSITE_URL'])
export const crawlModeSchema = z.enum(['BASIC', 'SITEMAP', 'FULL_SITE'])

export const createSourceBindingSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  sourceType: sourceTypeSchema,
  recordId: z.string().min(1),
  sourceId: z.string().optional(),
  canonicalUrl: z.string().url().optional(),
  knowledgeCollectionId: z.string().optional(),
  collectionKey: z.string().optional(),
  collectionName: z.string().optional(),
  crawlMode: crawlModeSchema.optional(),
  maxPages: z.number().int().positive().optional(),
  metadata: z.record(z.any()).optional(),
})

export const listSourceBindingsQuerySchema = z.object({
  tenantId: z.string().min(1),
  sourceType: sourceTypeSchema.optional(),
  knowledgeCollectionId: z.string().optional(),
})

