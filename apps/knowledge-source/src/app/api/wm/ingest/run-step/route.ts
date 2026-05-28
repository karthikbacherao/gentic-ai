import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { runKnowledgeWmStep } from '@/lib/wm/ingest-wm-step-service'

const dispatchSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().optional(),
  definitionKey: z.string().min(1),
  stepId: z.string().min(1),
  instanceId: z.string().min(1),
  inputPayloadJson: z.record(z.unknown()).optional(),
})

/**
 * POST /api/wm/ingest/run-step — agent-runtime executor for I4b knowledge WM steps.
 */
export async function POST(request: NextRequest) {
  try {
    const body = dispatchSchema.parse(await request.json())
    const result = await runKnowledgeWmStep(body)

    if (!result.ok) {
      return NextResponse.json(
        { success: false, code: result.code, error: result.message },
        { status: 422 },
      )
    }

    return NextResponse.json({ success: true, ...result })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }

    console.error(`Failed to run knowledge WM step`, error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : `Step failed`,
      },
      { status: 500 },
    )
  }
}
