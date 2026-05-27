import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { runIngestProcessorSchema } from '@/lib/ingestion/ingest-processor-schema'
import { runIngestProcessor } from '@/lib/ingestion/ingest-processor-service'

type RouteParams = { params: Promise<{ processorKey: string }> }

/**
 * POST /api/ingest/process/:processorKey — WM-friendly single processor route.
 */
export async function POST(
  request: NextRequest,
  context: RouteParams,
) {
  try {
    const { processorKey } = await context.params
    const body = await request.json()
    const payload = runIngestProcessorSchema.parse({
      ...body,
      processorKey,
    })
    const result = await runIngestProcessor(payload)

    return NextResponse.json({ success: true, ...result })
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
