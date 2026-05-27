import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { runIngestExtractSchema } from '@/lib/ingestion/ingest-extract-schema'
import { runIngestExtract } from '@/lib/ingestion/ingest-extract-service'

export async function POST(request: NextRequest) {
  try {
    const payload = runIngestExtractSchema.parse(await request.json())
    const result = await runIngestExtract(payload)

    return NextResponse.json(
      {
        success: true,
        extraction: result.extraction,
        created: result.created,
        reused: result.reused,
      },
      { status: result.created ? 201 : 200 },
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }

    console.error(`Failed to run ingest extract`, error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : `Extract failed`,
      },
      { status: 500 },
    )
  }
}
