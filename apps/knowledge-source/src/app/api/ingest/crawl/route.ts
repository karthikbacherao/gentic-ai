import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { startSiteCrawlSchema } from '@/lib/ingestion/crawl-schema'
import {
  advanceSiteCrawlPipelineForJob,
  startSiteCrawl,
} from '@/lib/ingestion/crawl-service'

export async function POST(request: NextRequest) {
  try {
    const payload = startSiteCrawlSchema.parse(await request.json())
    const result = await startSiteCrawl(payload)

    const shouldAdvance =
      payload.autoAdvance !== false && payload.startWm !== false
    const advance = shouldAdvance
      ? await advanceSiteCrawlPipelineForJob({
          tenantId: payload.tenantId,
          parentJobId: result.job.id,
        })
      : null

    return NextResponse.json(
      {
        success: true,
        job: result.job,
        checkpoint: result.checkpoint,
        created: result.created,
        wmInstanceId: result.wmInstanceId ?? null,
        advance,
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

    console.error(`Failed to start site crawl`, error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : `Crawl start failed`,
      },
      { status: 500 },
    )
  }
}
