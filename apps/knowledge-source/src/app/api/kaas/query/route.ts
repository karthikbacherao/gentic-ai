import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { runKaasQuerySchema } from '@/lib/kaas/kaas-query-schema'
import {
  KaasQueryAuthzError,
  runKaasQuery,
} from '@/lib/kaas/kaas-query-service'

export async function POST(request: NextRequest) {
  try {
    const payload = runKaasQuerySchema.parse(await request.json())
    const result = await runKaasQuery(payload)
    return NextResponse.json({
      success: true,
      ...result,
    })
  } catch (error) {
    if (error instanceof KaasQueryAuthzError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
          code: error.code,
          denials: error.denials,
        },
        { status: 403 },
      )
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : `KaaS query failed`,
      },
      { status: 500 },
    )
  }
}
