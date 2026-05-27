/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/ingest-processor-schema
 */

import { z } from 'zod'
import { INGEST_PROCESSOR_KEYS } from '@/lib/ingestion/ingest-processor-keys'

const processorKeySchema = z.union([
  z.enum(INGEST_PROCESSOR_KEYS),
  z.string().min(1),
])

export const runIngestProcessorSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  sourceDocumentId: z.string().min(1),
  processorKey: processorKeySchema,
  force: z.boolean().optional(),
})

export const runIngestProcessorPipelineSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  sourceDocumentId: z.string().min(1),
  force: z.boolean().optional(),
})
