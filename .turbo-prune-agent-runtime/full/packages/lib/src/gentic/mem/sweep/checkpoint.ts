import { z } from 'zod';

/**
 * Checkpoint record for incremental sweeps (**A9**). Persistence is orchestration-dependent (Redis, Workflow Manager state);
 * envelope is portable for callers to stash opaque **`cursor`** + counts.
 */
export const sweepCheckpointSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string(),
  sweepKey: z.string().min(1),
  cursor: z.string().optional(),
  processedCount: z.number().int().nonnegative(),
  startedAtIso: z.string().datetime(),
  updatedAtIso: z.string().datetime(),
});

export type SweepCheckpoint = z.infer<typeof sweepCheckpointSchema>;
