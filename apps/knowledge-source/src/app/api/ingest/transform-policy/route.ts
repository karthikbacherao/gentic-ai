import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  getIngestTransformPolicySchema,
  updateIngestTransformPolicySchema,
} from '@/lib/ingestion/ingest-transform-policy-schema'
import {
  loadIngestTransformPolicy,
  saveIngestTransformPolicy,
} from '@/lib/ingestion/ingest-transform-policy'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = getIngestTransformPolicySchema.parse({
      tenantId: searchParams.get(`tenantId`) || undefined,
      userId: searchParams.get(`userId`) || undefined,
    })

    const policy = await loadIngestTransformPolicy(query.tenantId, query.userId)
    return NextResponse.json({ success: true, policy })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }

    console.error(`Failed to load ingest transform policy`, error)
    return NextResponse.json(
      { success: false, error: `Failed to load policy` },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const payload = updateIngestTransformPolicySchema.parse(await request.json())
    await saveIngestTransformPolicy(payload.tenantId, payload.userId, {
      allowReidentify: payload.allowReidentify,
      enableLlmAssist: payload.enableLlmAssist,
      deidPatterns: payload.deidPatterns,
    })

    const policy = await loadIngestTransformPolicy(payload.tenantId, payload.userId)
    return NextResponse.json({ success: true, policy })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }

    console.error(`Failed to update ingest transform policy`, error)
    return NextResponse.json(
      { success: false, error: `Failed to update policy` },
      { status: 500 },
    )
  }
}
