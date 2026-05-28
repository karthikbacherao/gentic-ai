import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { runKaasQuery } from "@/lib/kaas/kaas-query-service"
import { db } from "@/lib/db"
import { getKnowledgeGraphRepository } from "@/lib/kg/kg-repository"

const querySchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  query: z.string().min(1),
  knowledgeCollectionId: z.string().optional(),
  topK: z.number().int().min(1).max(25).optional(),
})

type GraphNode = {
  id: string
  sourceChunkId?: string | null
}

type KaasResult = {
  sourceChunkId: string
  sourceDocumentId: string
  fileName: string
  documentClass: string
  chunkIndex: number
  score: number
  content: string
  metadata?: unknown
}

export async function POST(request: NextRequest) {
  try {
    const payload = querySchema.parse(await request.json())
    const response = await runKaasQuery({
      ...payload,
      retrievalMode: `hybrid`,
      topK: payload.topK ?? 8,
    })

    const repo = getKnowledgeGraphRepository()
    const graphNodes = (await repo.listNodesInSpace(
      payload.tenantId,
      payload.userId,
      `knowledge:org`,
      { limit: 800 },
    )) as unknown as GraphNode[]

    const chunkToNodeId = new Map<string, string>()
    for (const node of graphNodes) {
      if (node.sourceChunkId) {
        chunkToNodeId.set(node.sourceChunkId, node.id)
      }
    }

    const typedResults = response.results as KaasResult[]
    const resultChunkIds = typedResults.map((r: KaasResult) => r.sourceChunkId)
    const sourceDocs = await db.askbSourceDocument.findMany({
      where: {
        tenantId: payload.tenantId,
        id: { in: typedResults.map((r: KaasResult) => r.sourceDocumentId) },
      },
      select: {
        id: true,
        knowledgeCollectionId: true,
      },
    })
    const docCollectionMap = new Map(sourceDocs.map((d) => [d.id, d.knowledgeCollectionId ?? null]))

    const results = typedResults.map((result: KaasResult) => ({
      ...result,
      nodeId: chunkToNodeId.get(result.sourceChunkId) ?? null,
      knowledgeCollectionId: docCollectionMap.get(result.sourceDocumentId) ?? null,
      hasGraphNode: chunkToNodeId.has(result.sourceChunkId),
    }))

    return NextResponse.json({
      success: true,
      ...response,
      resultChunkIds,
      results,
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
        error: error instanceof Error ? error.message : `Query failed`,
      },
      { status: 500 },
    )
  }
}
