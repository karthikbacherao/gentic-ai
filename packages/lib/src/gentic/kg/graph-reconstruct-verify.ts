import type { KnowledgeGraphRepository } from './repository';
import { stableKnowledgeId } from './stable-node-id';

export type ExpectedGraphCounts = {
  sourceDocumentCount: number;
  sourceChunkCount: number;
  /** One region per document in P1. */
  regionCount: number;
  /** derived_from + membership_of + next_chunk (min per doc). */
  minEdgeCount: number;
};

export type GraphReconstructVerification = {
  passed: boolean;
  expected: ExpectedGraphCounts;
  actual: {
    sourceDocumentNodes: number;
    sourceChunkNodes: number;
    regionNodes: number;
    edgeKeys: number;
  };
  sample: {
    documentNodeFound: boolean;
    chunkNodeFound: boolean;
    sampleEdgeFound: boolean;
  };
  mismatches: string[];
};

export type VerifyReconstructedGraphInput = {
  tenantId: string;
  repo: KnowledgeGraphRepository;
  expected: ExpectedGraphCounts;
  sampleDocumentId?: string;
  sampleChunkId?: string;
};

/**
 * Compares Redis graph stats to corpus-derived expectations (G3).
 */
export async function verifyReconstructedGraph(
  input: VerifyReconstructedGraphInput,
): Promise<GraphReconstructVerification> {
  const stats = await input.repo.getTenantGraphStats(input.tenantId);
  const mismatches: string[] = [];

  if (stats.sourceDocumentNodes !== input.expected.sourceDocumentCount) {
    mismatches.push(
      `source_document nodes: expected ${input.expected.sourceDocumentCount}, got ${stats.sourceDocumentNodes}`,
    );
  }
  if (stats.sourceChunkNodes !== input.expected.sourceChunkCount) {
    mismatches.push(
      `source_chunk nodes: expected ${input.expected.sourceChunkCount}, got ${stats.sourceChunkNodes}`,
    );
  }
  if (stats.regionNodes !== input.expected.regionCount) {
    mismatches.push(
      `region nodes: expected ${input.expected.regionCount}, got ${stats.regionNodes}`,
    );
  }
  if (stats.edgeCount < input.expected.minEdgeCount) {
    mismatches.push(
      `edges: expected at least ${input.expected.minEdgeCount}, got ${stats.edgeCount}`,
    );
  }

  let documentNodeFound = false;
  let chunkNodeFound = false;
  let sampleEdgeFound = false;

  if (input.sampleDocumentId) {
    const docNodeId = stableKnowledgeId(
      input.tenantId,
      `source_document`,
      input.sampleDocumentId,
    );
    documentNodeFound = Boolean(
      await input.repo.getNode(input.tenantId, docNodeId),
    );
    if (!documentNodeFound) {
      mismatches.push(`sample document node missing: ${docNodeId}`);
    }
  }

  if (input.sampleChunkId) {
    const chunkNodeId = stableKnowledgeId(
      input.tenantId,
      `source_chunk`,
      input.sampleChunkId,
    );
    chunkNodeFound = Boolean(
      await input.repo.getNode(input.tenantId, chunkNodeId),
    );
    if (!chunkNodeFound) {
      mismatches.push(`sample chunk node missing: ${chunkNodeId}`);
    }

    if (input.sampleDocumentId) {
      const edges = await input.repo.listEdgesFrom(
        input.tenantId,
        chunkNodeId,
      );
      sampleEdgeFound = edges.some(
        (e) =>
          e.relationType === `derived_from` ||
          e.relationType === `membership_of` ||
          e.relationType === `next_chunk`,
      );
      if (!sampleEdgeFound) {
        mismatches.push(`sample chunk has no expected outbound edges`);
      }
    }
  }

  return {
    passed: mismatches.length === 0,
    expected: input.expected,
    actual: {
      sourceDocumentNodes: stats.sourceDocumentNodes,
      sourceChunkNodes: stats.sourceChunkNodes,
      regionNodes: stats.regionNodes,
      edgeKeys: stats.edgeCount,
    },
    sample: {
      documentNodeFound,
      chunkNodeFound,
      sampleEdgeFound,
    },
    mismatches,
  };
}
