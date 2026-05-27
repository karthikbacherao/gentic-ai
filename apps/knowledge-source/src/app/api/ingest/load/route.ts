import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { runIngestLoadSchema } from '@/lib/ingestion/ingest-load-schema'
import { runIngestLoad } from '@/lib/ingestion/ingest-load-service'

export async function POST(request: NextRequest) {
  try {
    const payload = runIngestLoadSchema.parse(await request.json())
    const result = await runIngestLoad(payload)

    return NextResponse.json(
      {
        success: true,
        chunks: result.chunks,
        chunkCount: result.chunkCount,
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

    console.error(`Failed to run ingest load`, error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : `Load failed`,
      },
      { status: 500 },
    )
  }
}
