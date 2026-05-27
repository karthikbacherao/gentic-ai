import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import {
  createSourceBindingSchema,
  listSourceBindingsQuerySchema,
} from '@/lib/ingestion/source-binding-schema'
import { resolveMaxPages } from '@/lib/ingestion/crawl-config'
import { resolveKnowledgeCollectionId } from '@/lib/ingestion/collection-resolver'

export async function POST(request: NextRequest) {
  try {
    const payload = createSourceBindingSchema.parse(await request.json())
    const knowledgeCollectionId = await resolveKnowledgeCollectionId(payload)
    const crawlMode = payload.crawlMode
    const maxPages = resolveMaxPages(crawlMode, payload.maxPages)

    const binding = await db.askbSourceBinding.upsert({
      where: {
        askb_source_binding_tenant_source_record: {
          tenantId: payload.tenantId,
          sourceType: payload.sourceType,
          recordId: payload.recordId,
        },
      },
      update: {
        userId: payload.userId,
        sourceId: payload.sourceId,
        canonicalUrl: payload.canonicalUrl,
        knowledgeCollectionId,
        crawlMode,
        maxPages,
        metadata: payload.metadata as object | undefined,
        status: 'active',
      },
      create: {
        tenantId: payload.tenantId,
        userId: payload.userId,
        sourceType: payload.sourceType,
        sourceId: payload.sourceId,
        recordId: payload.recordId,
        canonicalUrl: payload.canonicalUrl,
        knowledgeCollectionId,
        crawlMode,
        maxPages,
        metadata: payload.metadata as object | undefined,
      },
    })

    return NextResponse.json({ success: true, binding }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Failed to create source binding', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create source binding' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = listSourceBindingsQuerySchema.parse({
      tenantId: searchParams.get('tenantId') || undefined,
      sourceType: searchParams.get('sourceType') || undefined,
      knowledgeCollectionId: searchParams.get('knowledgeCollectionId') || undefined,
    })

    const bindings = await db.askbSourceBinding.findMany({
      where: {
        tenantId: query.tenantId,
        sourceType: query.sourceType,
        knowledgeCollectionId: query.knowledgeCollectionId,
      },
      include: {
        knowledgeCollection: {
          select: {
            id: true,
            key: true,
            name: true,
            crawlMode: true,
            maxPages: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    })

    return NextResponse.json({ success: true, bindings })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Failed to list source bindings', error)
    return NextResponse.json(
      { success: false, error: 'Failed to list source bindings' },
      { status: 500 }
    )
  }
}

