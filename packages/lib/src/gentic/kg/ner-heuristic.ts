import type { KgNerConfig } from './knowledge-graph-schema';

export type HeuristicEntity = {
  entityType: string;
  surface: string;
  startOffset: number;
  endOffset: number;
};

const EMAIL_RE =
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

const CAPITALIZED_PHRASE_RE =
  /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/g;

/**
 * Phase 1 regex/heuristic NER for post-ingest (K2); no LLM.
 */
export function extractHeuristicEntities(
  text: string,
  config: KgNerConfig,
): HeuristicEntity[] {
  if (!config.enabled || text.length < config.minTokenLength) {
    return [];
  }

  const found: HeuristicEntity[] = [];
  const seen = new Set<string>();

  const push = (entity: HeuristicEntity): void => {
    const key = `${entity.entityType}:${entity.surface.toLowerCase()}`;
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    found.push(entity);
  };

  for (const match of text.matchAll(EMAIL_RE)) {
    const surface = match[0];
    if (!surface) {
      continue;
    }
    push({
      entityType: `EMAIL`,
      surface,
      startOffset: match.index ?? 0,
      endOffset: (match.index ?? 0) + surface.length,
    });
    if (found.length >= config.maxEntitiesPerChunk) {
      return found;
    }
  }

  for (const match of text.matchAll(CAPITALIZED_PHRASE_RE)) {
    const surface = match[1] ?? match[0];
    if (!surface || surface.length < config.minTokenLength) {
      continue;
    }
    push({
      entityType: `ORG`,
      surface,
      startOffset: match.index ?? 0,
      endOffset: (match.index ?? 0) + surface.length,
    });
    if (found.length >= config.maxEntitiesPerChunk) {
      return found;
    }
  }

  return found;
}
