import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { crawlStatusQuerySchema } from '@/lib/ingestion/crawl-schema'
import { getCrawlStatus } from '@/lib/ingestion/crawl-service'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ jobId: string }> },
) {
  try {
    const { jobId } = await context.params
    const tenantId =
      request.nextUrl.searchParams.get(`tenantId`) ??
      request.headers.get(`x-tenant-id`)

    const { tenantId: parsedTenantId } = crawlStatusQuerySchema.parse({
      tenantId: tenantId ?? ``,
    })

    const status = await getCrawlStatus({
      tenantId: parsedTenantId,
      parentJobId: jobId,
    })

    return NextResponse.json({ success: true, crawl: status })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }

    const message = error instanceof Error ? error.message : `Crawl status failed`
    const statusCode = message.includes(`not found`) ? 404 : 500
    console.error(`Failed to get crawl status`, error)
    return NextResponse.json({ success: false, error: message }, { status: statusCode })
  }
}
