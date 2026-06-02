import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { advanceSiteCrawlSchema } from '@/lib/ingestion/crawl-schema'
import { advanceSiteCrawlPipelineForJob } from '@/lib/ingestion/crawl-service'

/**
 * POST /api/ingest/crawl/:jobId/advance — run discover + fan_out on knowledge-source.
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ jobId: string }> },
) {
  try {
    const { jobId } = await context.params
    const tenantId =
      request.nextUrl.searchParams.get(`tenantId`) ??
      request.headers.get(`x-tenant-id`)

    const { tenantId: parsedTenantId } = advanceSiteCrawlSchema.parse({
      tenantId: tenantId ?? ``,
    })

    const advance = await advanceSiteCrawlPipelineForJob({
      tenantId: parsedTenantId,
      parentJobId: jobId,
    })

    return NextResponse.json({ success: true, advance })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }

    const message =
      error instanceof Error ? error.message : `Crawl advance failed`
    const statusCode = message.includes(`not found`) ? 404 : 500
    console.error(`Failed to advance site crawl`, error)
    return NextResponse.json({ success: false, error: message }, { status: statusCode })
  }
}
