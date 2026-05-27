import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { updateIngestJobStatusSchema } from '@/lib/ingestion/ingest-job-schema'
import { updateIngestJobStatus } from '@/lib/ingestion/ingest-job-repository'

const patchQuerySchema = z.object({
  tenantId: z.string().min(1),
})

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await context.params
    const { searchParams } = new URL(request.url)
    const { tenantId } = patchQuerySchema.parse({
      tenantId: searchParams.get('tenantId') || undefined,
    })

    const job = await db.askbIngestJob.findFirst({
      where: { id: jobId, tenantId },
      include: {
        childJobs: { orderBy: { createdAt: 'asc' } },
      },
    })

    if (!job) {
      return NextResponse.json(
        { success: false, error: 'Ingest job not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, job })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { success: false, error: 'Failed to fetch ingest job' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await context.params
    const { searchParams } = new URL(request.url)
    const { tenantId } = patchQuerySchema.parse({
      tenantId: searchParams.get('tenantId') || undefined,
    })
    const body = updateIngestJobStatusSchema.parse(await request.json())

    const job = await updateIngestJobStatus(jobId, tenantId, body)

    return NextResponse.json({ success: true, job })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Failed to update ingest job', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update ingest job' },
      { status: 500 }
    )
  }
}
