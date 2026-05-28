import type { KgActivationProfile } from '../activation-profile';
import type { KnowledgeGraphRepository } from '../repository';
import type { KnowledgeNode } from '../schema';

const MEM_EMBEDDING_ATTR = `memEmbedding`;

function embeddingFromNode(node: KnowledgeNode): number[] | null {
  const raw = node.content.attributes?.[MEM_EMBEDDING_ATTR];
  if (!Array.isArray(raw)) {
    return null;
  }
  const vec: number[] = [];
  for (const x of raw) {
    if (typeof x !== `number` || !Number.isFinite(x)) {
      return null;
    }
    vec.push(x);
  }
  return vec.length >= 2 ? vec : null;
}

function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  const d = Math.sqrt(na) * Math.sqrt(nb);
  return d > 1e-12 ? dot / d : -1;
}

export type NearestRegionsParams = {
  tenantId: string;
  userId: string;
  spaceName: string;
  seedRegionIds: string[];
  queryEmbedding?: number[] | null;
  knowledgeCollectionId?: string | null;
  profile: KgActivationProfile;
  regionNodeType?: string;
};

/**
 * Expands retrieval into K nearest other regions (G4 §9.3).
 */
export async function expandNearestKnowledgeRegions(
  repo: KnowledgeGraphRepository,
  params: NearestRegionsParams,
): Promise<KnowledgeNode[]> {
  const k = Math.max(0, params.profile.nearestRegions);
  if (k === 0) {
    return [];
  }

  const regionType = params.regionNodeType ?? `knowledge_region`;
  const regions = await repo.listNodesInSpace(
    params.tenantId,
    params.userId,
    params.spaceName,
    {
      limit: 500,
      nodeTypes: [regionType],
      knowledgeCollectionId: params.knowledgeCollectionId,
    },
  );

  const seedSet = new Set(params.seedRegionIds);
  const candidates = regions.filter((r) => !seedSet.has(r.id));
  if (candidates.length === 0) {
    return [];
  }

  const qEmb = params.queryEmbedding;
  const ranked = candidates
    .map((region) => {
      const emb = embeddingFromNode(region);
      const score =
        qEmb && emb ? cosine(qEmb, emb) : 0.25;
      return { region, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, k);

  const chunkNodes: KnowledgeNode[] = [];
  const perRegionCap = Math.max(
    4,
    Math.floor(params.profile.maxGraphNodes / Math.max(1, k)),
  );

  for (const { region } of ranked) {
    const inRegion = await repo.listNodesInSpace(
      params.tenantId,
      params.userId,
      params.spaceName,
      {
        limit: perRegionCap,
        nodeTypes: [`source_chunk`],
        knowledgeCollectionId: params.knowledgeCollectionId,
      },
    );
    for (const chunk of inRegion) {
      if (chunk.regionId === region.id) {
        chunkNodes.push(chunk);
      }
    }
  }

  return chunkNodes;
}
