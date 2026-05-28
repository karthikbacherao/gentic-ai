import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  getKnowledgePublicationSchema,
  refreshKnowledgePublicationSchema,
} from '@/lib/kaas/kaas-publication-schema'
import {
  getKnowledgePublication,
  refreshKnowledgePublication,
} from '@/lib/kaas/kaas-publication-service'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const payload = getKnowledgePublicationSchema.parse({
      tenantId: searchParams.get('tenantId'),
      knowledgeCollectionId: searchParams.get('knowledgeCollectionId'),
    })
    const publication = await getKnowledgePublication(payload)
    return NextResponse.json({
      success: true,
      publication,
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
        error: error instanceof Error ? error.message : `Publication failed`,
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = refreshKnowledgePublicationSchema.parse(await request.json())
    const result = await refreshKnowledgePublication(payload)
    return NextResponse.json({
      success: true,
      publication: result.publication,
      qualityGates: result.qualityGates,
      publicationBlocked: result.publicationBlocked,
      shouldPublish: result.shouldPublish,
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
        error: error instanceof Error ? error.message : `Publication failed`,
      },
      { status: 500 },
    )
  }
}
