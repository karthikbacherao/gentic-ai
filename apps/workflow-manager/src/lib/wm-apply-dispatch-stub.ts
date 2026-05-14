import type { WorkflowDispatchPayload } from '@repo/lib/gentic/wm';
import {
  applySequentialDispatchCompletion,
  type DispatchSequentialApplyResult,
} from '@/lib/wm-complete-sequential-dispatch';

export type DispatchStubApplyResult = DispatchSequentialApplyResult;

/**
 * Dev / Phase-1 stub tick: sequential dispatch → **`STEP_COMPLETED`** (system actor) + advance.
 *
 * Does **not** auto-complete **`human_approval`** or **`parallelMap`** (ack-only at the tick).
 */
export async function applySequentialDispatchStub(
  redisEntryId: string,
  payload: WorkflowDispatchPayload,
): Promise<DispatchStubApplyResult> {
  return applySequentialDispatchCompletion(redisEntryId, payload, 'stub');
}
