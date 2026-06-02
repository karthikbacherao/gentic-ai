import { describe, expect, it } from "vitest"
import {
  createInMemoryKnowledgeGraphRepository,
  DEFAULT_KNOWLEDGE_GRAPH_SCHEMA,
} from "@repo/lib/gentic/kg"
import { runGraphProjectProcessor } from "@/lib/kg/processors/graph-project"
import { runNerReProcessor } from "@/lib/kg/processors/ner-re"
import { runRegionsProcessor } from "@/lib/kg/processors/regions"

function baseContext() {
  return {
    schema: DEFAULT_KNOWLEDGE_GRAPH_SCHEMA,
    document: {
      id: "doc-kg-1",
      tenantId: "tenant-kg-int",
      userId: "user-kg-int",
      knowledgeCollectionId: "col-kg-int",
      documentClass: "markdown",
      fileName: "index.md",
      contentHash: "hash-1",
      artifactVersion: 1,
      ingestArtifactId: "artifact-1",
      ingestTransformId: "transform-1",
    },
    chunks: [
      {
        id: "chunk-kg-1",
        chunkIndex: 0,
        content:
          "John Doe from Acme Corp can be reached at john@acme.com. Acme depends on Beta Systems.",
        embedding: [0.1, 0.2, 0.3],
        tokenEstimate: 30,
      },
      {
        id: "chunk-kg-2",
        chunkIndex: 1,
        content:
          "Acme Corp policy applies to Enterprise Teams and Product Engineering.",
        embedding: [0.11, 0.22, 0.33],
        tokenEstimate: 22,
      },
    ],
  }
}

describe("integration: schema-driven knowledge graph runtime", () => {
  it("graph-project materializes schema derivation nodes and links", async () => {
    const repo = createInMemoryKnowledgeGraphRepository()
    const ctx = { ...baseContext(), repo }

    const result = await runGraphProjectProcessor(ctx)
    expect(result.nodesUpserted).toBeGreaterThanOrEqual(3)
    expect(result.edgesUpserted).toBeGreaterThanOrEqual(2)

    const allNodes = await repo.listNodesInSpace(
      ctx.document.tenantId,
      ctx.document.userId,
      ctx.schema.orgSpaceName,
      { limit: 2000 },
    )
    const derived = allNodes.filter((n) => n.tags.some((t) => t.startsWith("derived:")))
    expect(derived.length).toBeGreaterThan(0)
    expect(derived.some((n) => n.nodeType === "summary")).toBe(true)
  })

  it("ner/re uses schema config and creates entity + relationship artifacts", async () => {
    const repo = createInMemoryKnowledgeGraphRepository()
    const ctx = { ...baseContext(), repo }

    await runGraphProjectProcessor(ctx)
    const result = await runNerReProcessor(ctx)

    expect(result.entitiesMinted).toBeGreaterThan(0)
    expect(result.edgesUpserted).toBeGreaterThan(0)

    const allNodes = await repo.listNodesInSpace(
      ctx.document.tenantId,
      ctx.document.userId,
      ctx.schema.orgSpaceName,
      { limit: 2000 },
    )
    const relationshipNodes = allNodes.filter((n) => n.nodeType === "relationship")
    expect(relationshipNodes.length).toBeGreaterThanOrEqual(1)
    expect(relationshipNodes[0]?.content.attributes?.extractorModelId).toBe(
      ctx.schema.relationshipExtraction.model.modelId,
    )
  })

  it("regions processor writes regional summary node and region attributes", async () => {
    const repo = createInMemoryKnowledgeGraphRepository()
    const ctx = { ...baseContext(), repo }
    await runGraphProjectProcessor(ctx)

    const result = await runRegionsProcessor(ctx)
    expect(result.regionId).toBeTruthy()
    expect(result.nodesUpserted).toBe(2)

    const allNodes = await repo.listNodesInSpace(
      ctx.document.tenantId,
      ctx.document.userId,
      ctx.schema.orgSpaceName,
      { limit: 2000 },
    )
    const region = allNodes.find((n) => n.id === result.regionId)
    expect(region).toBeTruthy()
    expect(region?.content.attributes?.regionalSummary).toBeTruthy()

    const regionalSummaryNodes = allNodes.filter(
      (n) => n.nodeType === ctx.schema.regions.regionalSummaryNodeType,
    )
    expect(regionalSummaryNodes.length).toBeGreaterThanOrEqual(1)
    expect(regionalSummaryNodes[0]?.content.summary).toBeTruthy()
  })
})

