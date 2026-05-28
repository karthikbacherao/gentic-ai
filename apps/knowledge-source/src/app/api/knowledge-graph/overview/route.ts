import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { db } from "@/lib/db"
import { getKnowledgeGraphRepository } from "@/lib/kg/kg-repository"

const querySchema = z.object({
  tenantId: z.string().min(1),
})

type GraphNode = {
  id: string
  nodeType: string
  tags: string[]
  regionId?: string | null
  content?: { summary?: string; text?: string; attributes?: Record<string, unknown> }
}

function toNodeTitle(node: GraphNode): string {
  if (node.content?.summary) return node.content.summary
  if (node.content?.text) return node.content.text.slice(0, 90)
  return `${node.nodeType}:${node.id.slice(0, 8)}`
}

export async function GET(request: NextRequest) {
  try {
    const { tenantId } = querySchema.parse({
      tenantId: request.nextUrl.searchParams.get(`tenantId`) ?? ``,
    })

    const [tenantDoc, collectionCount, sourceDocCount, sourceChunkCount, traceCount] = await Promise.all([
      db.askbSourceDocument.findFirst({
        where: { tenantId },
        select: { userId: true },
      }),
      db.askbKnowledgeCollection.count({ where: { tenantId } }),
      db.askbSourceDocument.count({ where: { tenantId } }),
      db.askbSourceChunk.count({ where: { tenantId } }),
      db.askbKnowledgeQueryTrace.count({ where: { tenantId } }),
    ])

    const userId = tenantDoc?.userId ?? `system`
    const repo = getKnowledgeGraphRepository()
    const stats = await repo.getTenantGraphStats(tenantId)
    const allNodes = (await repo.listNodesInSpace(tenantId, userId, `knowledge:org`, {
      limit: 500,
    })) as unknown as GraphNode[]
    const explicitRegionNodes = allNodes.filter((n) => n.nodeType === `region`)
    const regionUsage = new Map<string, { count: number; tags: Set<string> }>()
    for (const node of allNodes) {
      if (!node.regionId) continue
      const current = regionUsage.get(node.regionId) ?? { count: 0, tags: new Set<string>() }
      current.count += 1
      for (const tag of node.tags ?? []) {
        current.tags.add(tag)
      }
      regionUsage.set(node.regionId, current)
    }

    const explicitById = new Map(explicitRegionNodes.map((n) => [n.id, n]))
    const fallbackRegions = Array.from(regionUsage.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 12)
      .map(([regionId, meta]) => {
        const explicit = explicitById.get(regionId)
        if (explicit) {
          return {
            id: explicit.id,
            title: toNodeTitle(explicit),
            summary: explicit.content?.summary ?? `Top region by node activity (${meta.count} nodes)`,
            tags: explicit.tags ?? [],
          }
        }
        return {
          id: regionId,
          title: `Region ${regionId.slice(0, 8)}`,
          summary: `Derived region from ${meta.count} node(s)`,
          tags: Array.from(meta.tags).slice(0, 6),
        }
      })

    const tagCounts = new Map<string, number>()
    for (const node of allNodes) {
      for (const tag of node.tags ?? []) {
        tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
      }
    }
    const topTopics = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag, count]) => ({ tag, count }))

    return NextResponse.json({
      success: true,
      tenantId,
      stats: {
        ...stats,
        collectionCount,
        sourceDocCount,
        sourceChunkCount,
        traceCount,
      },
      topTopics,
      regions: fallbackRegions,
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
        error: error instanceof Error ? error.message : `Failed to load overview`,
      },
      { status: 500 },
    )
  }
}
