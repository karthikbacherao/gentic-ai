import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { startSiteCrawlSchema } from '@/lib/ingestion/crawl-schema'
import {
  advanceSiteCrawlPipelineForJob,
  scheduleSiteCrawlPipelineAdvance,
  startSiteCrawl,
} from '@/lib/ingestion/crawl-service'
import { ensureDefaultKnowledgeWmDefinitions } from '@/lib/wm/knowledge-workflow-manager-client'

export async function POST(request: NextRequest) {
  try {
    const payload = startSiteCrawlSchema.parse(await request.json())
    const deferAdvance = payload.autoAdvance === false

    const result = await startSiteCrawl({
      ...payload,
      // Parent WM start is deferred with async advance so the HTTP response stays fast.
      startWm: deferAdvance ? false : payload.startWm,
    })

    if (deferAdvance) {
      scheduleSiteCrawlPipelineAdvance({
        tenantId: payload.tenantId,
        userId: payload.userId,
        parentJobId: result.job.id,
        startWm: payload.startWm !== false,
      })

      return NextResponse.json(
        {
          success: true,
          job: result.job,
          checkpoint: result.checkpoint,
          created: result.created,
          wmInstanceId: result.wmInstanceId ?? null,
          advance: null,
          scheduled: true,
        },
        { status: result.created ? 201 : 200 },
      )
    }

    const shouldAdvance = payload.startWm !== false
    const advance = shouldAdvance
      ? await (async () => {
          await ensureDefaultKnowledgeWmDefinitions()
          return advanceSiteCrawlPipelineForJob({
            tenantId: payload.tenantId,
            parentJobId: result.job.id,
          })
        })()
      : null

    return NextResponse.json(
      {
        success: true,
        job: result.job,
        checkpoint: result.checkpoint,
        created: result.created,
        wmInstanceId: result.wmInstanceId ?? null,
        advance,
        scheduled: false,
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
