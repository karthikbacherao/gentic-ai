import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  getIngestChunkConfigSchema,
  updateIngestChunkConfigSchema,
} from '@/lib/ingestion/ingest-chunk-config-schema'
import {
  loadIngestChunkConfig,
  saveIngestChunkConfig,
} from '@/lib/ingestion/ingest-chunk-config'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = getIngestChunkConfigSchema.parse({
      tenantId: searchParams.get(`tenantId`) || undefined,
      userId: searchParams.get(`userId`) || undefined,
    })

    const config = await loadIngestChunkConfig(query.tenantId, query.userId)
    return NextResponse.json({ success: true, config })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }

    console.error(`Failed to load ingest chunk config`, error)
    return NextResponse.json(
      { success: false, error: `Failed to load chunk config` },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const payload = updateIngestChunkConfigSchema.parse(await request.json())
    await saveIngestChunkConfig({
      tenantId: payload.tenantId,
      userId: payload.userId,
      chunkTokens: payload.chunkTokens,
      overlapTokens: payload.overlapTokens,
    })

    const config = await loadIngestChunkConfig(payload.tenantId, payload.userId)
    return NextResponse.json({ success: true, config })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }

    console.error(`Failed to update ingest chunk config`, error)
    return NextResponse.json(
      { success: false, error: `Failed to update chunk config` },
      { status: 500 },
    )
  }
}
