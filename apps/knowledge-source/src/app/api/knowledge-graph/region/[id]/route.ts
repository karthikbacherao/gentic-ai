import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { getKnowledgeGraphRepository } from "@/lib/kg/kg-repository"

const querySchema = z.object({
  tenantId: z.string().min(1),
})

type RouteContext = { params: Promise<{ id: string }> }

type GraphNode = {
  id: string
  userId: string
  spaceName: string
  nodeType: string
  regionId?: string | null
  tags: string[]
  content?: { summary?: string; text?: string; attributes?: Record<string, unknown> }
  scores?: { quality?: number; relevanceBase?: number; recency?: number; reinforcement?: number }
}

function snippetFromText(text?: string | null): string {
  const safe = text ?? ``
  if (!safe) return `No summary available`
  return safe.length > 140 ? `${safe.slice(0, 140)}...` : safe
}

function nodeSnippet(node: GraphNode): string {
  const text = node.content?.summary ?? node.content?.text ?? ``
  if (!text) return `No summary available`
  return text.length > 140 ? `${text.slice(0, 140)}...` : text
}

function nodeTitle(node: GraphNode): string {
  if (node.content?.summary) return node.content.summary
  if (node.content?.text) return node.content.text.slice(0, 90)
  return `${node.nodeType}:${node.id.slice(0, 8)}`
}

function rankScore(node: GraphNode): number {
  const s = node.scores
  if (!s) return 0
  return (s.quality ?? 0) + (s.relevanceBase ?? 0) + (s.recency ?? 0) + (s.reinforcement ?? 0)
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const { tenantId } = querySchema.parse({
      tenantId: request.nextUrl.searchParams.get(`tenantId`) ?? ``,
    })

    const repo = getKnowledgeGraphRepository()
    const regionNode = (await repo.getNode(tenantId, id)) as GraphNode | null
    if (!regionNode) {
      return NextResponse.json({ success: false, error: `Region not found` }, { status: 404 })
    }

    const nodes = (await repo.listNodesInSpace(
      tenantId,
      regionNode.userId,
      regionNode.spaceName,
      { limit: 1200 },
    )) as unknown as GraphNode[]

    const topNodes = nodes
      .filter((n) => n.regionId === id && n.nodeType !== `region`)
      .sort((a, b) => rankScore(b) - rankScore(a))
      .slice(0, 12)
      .map((n) => ({
        id: n.id,
        nodeType: n.nodeType,
        title: nodeTitle(n),
        summary: n.content?.summary ?? null,
        tags: n.tags ?? [],
        score: rankScore(n),
      }))

    const topicCounts = new Map<string, number>()
    for (const node of nodes.filter((n) => n.regionId === id)) {
      for (const tag of node.tags ?? []) {
        topicCounts.set(tag, (topicCounts.get(tag) ?? 0) + 1)
      }
    }
    const topics = Array.from(topicCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([tag, count]) => ({ tag, count }))

    const nearbyRegions = nodes
      .filter((n) => n.nodeType === `region` && n.id !== id)
      .slice(0, 8)
      .map((n) => ({
        id: n.id,
        title: nodeTitle(n),
        tags: n.tags ?? [],
      }))

    return NextResponse.json({
      success: true,
      region: {
        id: regionNode.id,
        title: nodeTitle(regionNode),
        summary: regionNode.content?.summary ?? null,
        regionalSummary:
          (regionNode.content?.attributes?.regionalSummary as string | undefined) ??
          regionNode.content?.summary ??
          null,
        nodeType: regionNode.nodeType,
        tags: regionNode.tags ?? [],
      },
      stats: {
        topNodeCount: topNodes.length,
        topicCount: topics.length,
      },
      topics,
      topNodes,
      topNodesList: topNodes.map((n) => ({
        id: n.id,
        nodeType: n.nodeType,
        summarySnippet: snippetFromText(n.summary),
      })),
      nearbyRegions,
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
        error: error instanceof Error ? error.message : `Failed to load region`,
      },
      { status: 500 },
    )
  }
}
