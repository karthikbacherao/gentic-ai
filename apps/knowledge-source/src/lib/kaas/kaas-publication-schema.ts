/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/kaas/kaas-publication-schema
 */

import { z } from 'zod'

export const refreshKnowledgePublicationSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  knowledgeCollectionId: z.string().min(1),
  markPublished: z.boolean().optional().default(true),
})

export const getKnowledgePublicationSchema = z.object({
  tenantId: z.string().min(1),
  knowledgeCollectionId: z.string().min(1),
})
