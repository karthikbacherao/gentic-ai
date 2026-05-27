import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  runIngestProcessorPipelineSchema,
  runIngestProcessorSchema,
} from '@/lib/ingestion/ingest-processor-schema'
import {
  runIngestProcessor,
  runIngestProcessorPipeline,
} from '@/lib/ingestion/ingest-processor-service'

/**
 * POST /api/ingest/process — run one processor or full I9 pipeline.
 *
 * Body: runIngestProcessorSchema OR runIngestProcessorPipelineSchema
 * (pipeline when processorKey is omitted).
 */
export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json()

    if (
      body &&
      typeof body === `object` &&
      !(`processorKey` in body)
    ) {
      const payload = runIngestProcessorPipelineSchema.parse(body)
      const result = await runIngestProcessorPipeline(payload)
      return NextResponse.json({ success: true, pipeline: true, ...result })
    }

    const payload = runIngestProcessorSchema.parse(body)
    const result = await runIngestProcessor(payload)
    return NextResponse.json({ success: true, pipeline: false, ...result })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }

    console.error(`Failed to run ingest processor`, error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : `Processor failed`,
      },
      { status: 500 },
    )
  }
}
