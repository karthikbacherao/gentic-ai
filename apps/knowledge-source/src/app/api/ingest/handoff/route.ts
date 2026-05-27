import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { runIngestHandoffSchema } from '@/lib/ingestion/ingest-handoff-schema'
import { runIngestHandoff } from '@/lib/ingestion/ingest-handoff-service'

export async function POST(request: NextRequest) {
  try {
    const payload = runIngestHandoffSchema.parse(await request.json())
    const result = await runIngestHandoff(payload)

    return NextResponse.json(
      {
        success: true,
        sourceDocument: result.sourceDocument,
        sourceChunks: result.sourceChunks,
        chunkCount: result.sourceChunks.length,
        created: result.created,
        reused: result.reused,
        workflowEnqueue: result.workflowEnqueue,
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

    console.error(`Failed to run ingest handoff`, error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : `Handoff failed`,
      },
      { status: 500 },
    )
  }
}
