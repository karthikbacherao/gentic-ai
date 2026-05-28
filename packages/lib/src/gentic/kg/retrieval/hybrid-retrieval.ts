import type { KgActivationProfile } from '../activation-profile';
import type { KnowledgeGraphRepository } from '../repository';
import type { KnowledgeNode } from '../schema';
import { activateKnowledgeGraph } from './graph-activation';
import { expandNearestKnowledgeRegions } from './nearest-regions';

export type VectorSeed = {
  sourceChunkId: string;
  sourceDocumentId: string;
  score: number;
  graphNodeId: string;
};

export type HybridRetrievalParams = {
  tenantId: string;
  userId: string;
  spaceName: string;
  vectorSeeds: VectorSeed[];
  queryEmbedding?: number[] | null;
  knowledgeCollectionId?: string | null;
  profile: KgActivationProfile;
  regionNodeType?: string;
};

export type HybridRetrievalExplainability = {
  vectorSeedCount: number;
  activatedNodeCount: number;
  regionExpansionCount: number;
  traversedEdgeCount: number;
  profileId: string;
};

export type HybridRetrievalResult = {
  activatedChunkNodeIds: string[];
  explainability: HybridRetrievalExplainability;
};

function chunkNodeIds(nodes: KnowledgeNode[]): string[] {
  const ids: string[] = [];
  for (const n of nodes) {
    if (n.nodeType === `source_chunk` && n.sourceChunkId) {
      ids.push(n.sourceChunkId);
    }
  }
  return ids;
}

/**
 * Merges pgvector seeds with Redis graph activation + nearest regions (G4).
 */
export async function runHybridKnowledgeRetrieval(
  repo: KnowledgeGraphRepository,
  params: HybridRetrievalParams,
): Promise<HybridRetrievalResult> {
  const topSeeds = params.vectorSeeds
    .sort((a, b) => b.score - a.score)
    .slice(0, params.profile.hybridTopN);

  const seedNodeIds = topSeeds.map((s) => s.graphNodeId);
  const activation = await activateKnowledgeGraph(repo, {
    tenantId: params.tenantId,
    seedNodeIds,
    profile: params.profile,
  });

  const seedRegionIds = activation.nodes
    .map((n) => n.regionId)
    .filter((id): id is string => Boolean(id));

  const regionChunks = await expandNearestKnowledgeRegions(repo, {
    tenantId: params.tenantId,
    userId: params.userId,
    spaceName: params.spaceName,
    seedRegionIds: [...new Set(seedRegionIds)],
    queryEmbedding: params.queryEmbedding,
    knowledgeCollectionId: params.knowledgeCollectionId,
    profile: params.profile,
    regionNodeType: params.regionNodeType,
  });

  const merged = new Map<string, KnowledgeNode>();
  for (const n of activation.nodes) {
    merged.set(n.id, n);
  }
  for (const n of regionChunks) {
    merged.set(n.id, n);
  }

  const activatedChunkNodeIds = [
    ...new Set([
      ...topSeeds.map((s) => s.sourceChunkId),
      ...chunkNodeIds([...merged.values()]),
    ]),
  ].slice(0, params.profile.maxGraphNodes);

  return {
    activatedChunkNodeIds,
    explainability: {
      vectorSeedCount: topSeeds.length,
      activatedNodeCount: merged.size,
      regionExpansionCount: regionChunks.length,
      traversedEdgeCount: activation.traversedEdgeCount,
      profileId: params.profile.id,
    },
  };
}
