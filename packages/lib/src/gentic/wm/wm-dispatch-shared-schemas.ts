import { z } from 'zod';

/** Persisted on `AskableWmDefinition.compiledGraphJson` steps (`parallelMap`). */
export const compiledParallelMapSchema = z.object({
  maxShards: z.number().int().positive().max(10_000),
  joinPolicy: z.literal('all_succeeded'),
});

/** Per-step task payload for agent workflows (D1.2); persisted on `compiledGraphJson` steps. */
export const compiledAgentTaskSchema = z
  .object({
    instructions: z.string().min(1).max(100_000),
    details: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

/** Step-level knowledge ceiling (subset of B5.3). */
export const compiledAgentKnowledgeScopeSchema = z
  .object({
    allowedCollections: z.array(z.string().min(1).max(256)).max(64).optional(),
  })
  .strict();
