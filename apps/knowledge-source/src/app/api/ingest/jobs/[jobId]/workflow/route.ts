import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  autoAdvanceFileIngestForJob,
  reconcileIngestHandoffForJob,
  startFileIngestWorkflowForJob,
  syncIngestJobFromWmInstance,
} from '@/lib/wm/ingest-wm-orchestration'

const tenantQuerySchema = z.object({
  tenantId: z.string().min(1),
})

type RouteParams = { params: Promise<{ jobId: string }> }

/**
 * POST /api/ingest/jobs/:jobId/workflow — start I4b file ingest WM for a job.
 */
export async function POST(
  request: NextRequest,
  context: RouteParams,
) {
  try {
    const { jobId } = await context.params
    const { tenantId } = tenantQuerySchema.parse({
      tenantId: new URL(request.url).searchParams.get(`tenantId`),
    })

    const result = await startFileIngestWorkflowForJob({ tenantId, jobId })
    const advance =
      result.started && result.wmConfigured
        ? await autoAdvanceFileIngestForJob({ tenantId, jobId })
        : null
    return NextResponse.json({ success: true, ...result, autoAdvance: advance })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : `Failed to start workflow`,
      },
      { status: 500 },
    )
  }
}

/**
 * GET /api/ingest/jobs/:jobId/workflow — sync job status from linked WM instance.
 */
export async function GET(
  request: NextRequest,
  context: RouteParams,
) {
  try {
    const { jobId } = await context.params
    const { tenantId } = tenantQuerySchema.parse({
      tenantId: new URL(request.url).searchParams.get(`tenantId`),
    })

    const result = await syncIngestJobFromWmInstance({ tenantId, jobId })
    const handoff = await reconcileIngestHandoffForJob({
      tenantId,
      jobId,
      enqueueWorkflows: true,
    })
    return NextResponse.json({
      success: true,
      ...result,
      handoffReconcile: handoff.reconciled
        ? {
            reconciled: true,
            sourceDocumentId: handoff.sourceDocumentId,
            chunkCount: handoff.chunkCount,
            reused: handoff.reused,
          }
        : { reconciled: false, reason: handoff.reason },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : `Failed to sync workflow`,
      },
      { status: 500 },
    )
  }
}
