import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { registerKnowledgeWorkflowDefinitions } from '@/lib/wm/knowledge-workflow-manager-client'

const bodySchema = z.object({
  tenantId: z.string().min(1),
  /** Admin-only: bind customized graphs to a specific tenant instead of shared defaults. */
  forceTenantRegistration: z.boolean().optional(),
})

/**
 * POST /api/wm/knowledge/register-definitions — register I4b SYSTEM workflows with WM.
 */
export async function POST(request: NextRequest) {
  try {
    const { tenantId, forceTenantRegistration } = bodySchema.parse(await request.json())
    const result = await registerKnowledgeWorkflowDefinitions({
      tenantId,
      forceTenantRegistration,
    })

    return NextResponse.json({ success: true, ...result })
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
        error: error instanceof Error ? error.message : `Registration failed`,
      },
      { status: 500 },
    )
  }
}
