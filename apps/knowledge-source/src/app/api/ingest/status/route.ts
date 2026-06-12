import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getIngestWorkflowStatus } from '@/lib/ingestion/ingest-status'

const querySchema = z.object({
  tenantId: z.string().min(1),
  jobId: z.string().min(1),
})

/**
 * GET /api/ingest/status — poll parent/child ingestion workflow progress.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = querySchema.parse({
      tenantId: searchParams.get('tenantId'),
      jobId: searchParams.get('jobId'),
    })

    const status = await getIngestWorkflowStatus({
      tenantId: query.tenantId,
      jobId: query.jobId,
    })

    if (!status) {
      return NextResponse.json(
        { success: false, error: 'Ingest job not found' },
        { status: 404 },
      )
    }

    return NextResponse.json({ success: true, status })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: error.issues },
        { status: 400 },
      )
    }

    console.error('Failed to read ingest status', error)
    return NextResponse.json(
      { success: false, error: 'Failed to read ingest status' },
      { status: 500 },
    )
  }
}
