import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import {
  createIngestJobSchema,
  listIngestJobsQuerySchema,
} from '@/lib/ingestion/ingest-job-schema'
import { createIngestJob } from '@/lib/ingestion/ingest-job-repository'

export async function POST(request: NextRequest) {
  try {
    const payload = createIngestJobSchema.parse(await request.json())
    const result = await createIngestJob(payload)

    return NextResponse.json(
      {
        success: true,
        job: result.job,
        created: result.created,
      },
      { status: result.created ? 201 : 200 }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Failed to create ingest job', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create ingest job' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = listIngestJobsQuerySchema.parse({
      tenantId: searchParams.get('tenantId') || undefined,
      status: searchParams.get('status') || undefined,
      parentJobId: searchParams.get('parentJobId') || undefined,
      correlationId: searchParams.get('correlationId') || undefined,
    })

    const jobs = await db.askbIngestJob.findMany({
      where: {
        tenantId: query.tenantId,
        status: query.status,
        parentJobId: query.parentJobId,
        correlationId: query.correlationId,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })

    return NextResponse.json({ success: true, jobs })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Failed to list ingest jobs', error)
    return NextResponse.json(
      { success: false, error: 'Failed to list ingest jobs' },
      { status: 500 }
    )
  }
}
