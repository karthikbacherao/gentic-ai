import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { reidentifyIngestTextSchema } from '@/lib/ingestion/ingest-transform-schema'
import { reidentifyIngestText } from '@/lib/ingestion/ingest-transform-service'

export async function POST(request: NextRequest) {
  try {
    const payload = reidentifyIngestTextSchema.parse(await request.json())
    const result = await reidentifyIngestText(payload)

    return NextResponse.json({
      success: true,
      text: result.text,
      mappingCount: result.mappingCount,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }

    console.error(`Failed to reidentify ingest text`, error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : `Reidentify failed`,
      },
      { status: 500 },
    )
  }
}
