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
  scores?: Record<string, number>
  source?: { type?: string; refId?: string; provenance?: string[] }
  policy?: Record<string, unknown>
}

type GraphEdge = {
  fromNodeId: string
  toNodeId: string
  relationType: string
  weight?: number
}

function titleForNode(node: GraphNode): string {
  if (node.content?.summary) return node.content.summary
  if (node.content?.text) return node.content.text.slice(0, 90)
  return `${node.nodeType}:${node.id.slice(0, 8)}`
}

function summarySnippet(node: GraphNode): string {
  const text = node.content?.summary ?? node.content?.text ?? ``
  if (!text) return `No summary available`
  return text.length > 160 ? `${text.slice(0, 160)}...` : text
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const { tenantId } = querySchema.parse({
      tenantId: request.nextUrl.searchParams.get(`tenantId`) ?? ``,
    })

    const repo = getKnowledgeGraphRepository()
    const node = (await repo.getNode(tenantId, id)) as GraphNode | null
    if (!node) {
      return NextResponse.json(
        { success: false, error: `Node not found` },
        { status: 404 },
      )
    }

    const [edgesFrom, allNodes] = await Promise.all([
      repo.listEdgesFrom(tenantId, id),
      repo.listNodesInSpace(tenantId, node.userId, node.spaceName, { limit: 800 }),
    ])

    const allTyped = allNodes as unknown as GraphNode[]
    const edgeRows = edgesFrom as unknown as GraphEdge[]
    const relatedNodeIds = new Set(edgeRows.map((e) => e.toNodeId))
    const relatedNodes = allTyped
      .filter((n) => relatedNodeIds.has(n.id))
      .map((n) => ({
        id: n.id,
        nodeType: n.nodeType,
        title: titleForNode(n),
        regionId: n.regionId ?? null,
        tags: n.tags ?? [],
        summarySnippet: summarySnippet(n),
      }))

    const sameRegionNodes = allTyped
      .filter((n) => n.id !== id && node.regionId && n.regionId === node.regionId)
      .slice(0, 3)
      .map((n) => ({
        id: n.id,
        nodeType: n.nodeType,
        title: titleForNode(n),
        tags: n.tags ?? [],
        summarySnippet: summarySnippet(n),
      }))

    const nearbyRegionNodes = allTyped
      .filter(
        (n) =>
          n.id !== id &&
          n.nodeType === `region` &&
          n.id !== node.regionId &&
          n.regionId !== node.regionId,
      )
      .slice(0, 5)
      .map((n) => ({
        id: n.id,
        title: titleForNode(n),
        tags: n.tags ?? [],
        summarySnippet: summarySnippet(n),
      }))

    const groupedRelated = {
      relationships: relatedNodes.filter((n) => n.nodeType.includes(`relationship`)),
      ners: relatedNodes.filter((n) => n.nodeType.includes(`entity`) || n.nodeType.includes(`ner`)),
      insights: relatedNodes.filter((n) => n.nodeType.includes(`insight`)),
      facts: relatedNodes.filter((n) => n.nodeType.includes(`fact`)),
      applications: relatedNodes.filter((n) => n.nodeType.includes(`application`)),
      other: relatedNodes.filter(
        (n) =>
          !n.nodeType.includes(`relationship`) &&
          !n.nodeType.includes(`entity`) &&
          !n.nodeType.includes(`ner`) &&
          !n.nodeType.includes(`insight`) &&
          !n.nodeType.includes(`fact`) &&
          !n.nodeType.includes(`application`),
      ),
    }

    return NextResponse.json({
      success: true,
      node,
      summary: {
        title: titleForNode(node),
        summaryText: node.content?.summary ?? node.content?.text ?? null,
        nodeType: node.nodeType,
        nodeId: node.id,
        regionId: node.regionId ?? null,
        tagCount: node.tags?.length ?? 0,
        relatedCount: relatedNodes.length,
        sourceType: node.source?.type ?? null,
        sourceRefId: node.source?.refId ?? null,
        piiClass:
          typeof node.policy?.[`piiClass`] === `string`
            ? (node.policy?.[`piiClass`] as string)
            : null,
      },
      edgesFrom: edgeRows,
      relatedNodes,
      groupedRelated,
      rightColumn: {
        sameRegionNodes,
        nearbyRegions: nearbyRegionNodes,
      },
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
        error: error instanceof Error ? error.message : `Failed to load node`,
      },
      { status: 500 },
    )
  }
}
