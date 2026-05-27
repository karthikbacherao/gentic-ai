import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { runIngestTransformSchema } from '@/lib/ingestion/ingest-transform-schema'
import { runIngestTransform } from '@/lib/ingestion/ingest-transform-service'

export async function POST(request: NextRequest) {
  try {
    const payload = runIngestTransformSchema.parse(await request.json())
    const result = await runIngestTransform(payload)

    return NextResponse.json(
      {
        success: true,
        transform: result.transform,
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

    console.error(`Failed to run ingest transform`, error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : `Transform failed`,
      },
      { status: 500 },
    )
  }
}
