import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { reconstructTenantGraphSchema } from '@/lib/kg/graph-reconstruct-schema'
import { reconstructTenantGraph } from '@/lib/kg/graph-reconstruct-service'

export async function POST(request: NextRequest) {
  try {
    const payload = reconstructTenantGraphSchema.parse(await request.json())
    const result = await reconstructTenantGraph(payload)

    return NextResponse.json({
      success: true,
      ...result,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: `Validation failed`, details: error.issues },
        { status: 400 },
      )
    }

    console.error(`Failed to reconstruct tenant graph`, error)
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : `Graph reconstruct failed`,
      },
      { status: 500 },
    )
  }
}
