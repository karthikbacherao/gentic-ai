import { z } from 'zod'

export const reconstructTenantGraphSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  knowledgeCollectionId: z.string().optional().nullable(),
  force: z.boolean().optional(),
  clearGraph: z.boolean().optional(),
  verifyOnly: z.boolean().optional(),
})
