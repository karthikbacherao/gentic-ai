/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/ops/shared/run-via-adapter
 *
 * Delegates op execution to injected adapter hooks (H7 wires handlers).
 */

import type { IntegrationRunContext } from '../../runner/contracts.js';
import { IntegrationAdapterNotReadyError } from './errors.js';

/**
 * Invokes a named adapter function from `ctx.adapters` when present.
 *
 * @param ctx - Runner-assembled context.
 * @param opId - Stable operation id for error messages.
 * @param adapterKey - Key on `ctx.adapters` (e.g. `listContactsRaw`).
 * @param input - Parsed Zod input for the op.
 *
 * Invariants:
 *
 * - Throws {@link IntegrationAdapterNotReadyError} until H7 registers handlers.
 */
export async function runViaAdapter<TInput, TResult>(
  ctx: IntegrationRunContext<TInput>,
  opId: string,
  adapterKey: string,
  input: TInput,
): Promise<TResult> {

  const handler = ctx.adapters[adapterKey];
  if (typeof handler !== `function`) {
    throw new IntegrationAdapterNotReadyError(opId);
  }
  return (handler as (c: typeof ctx, i: TInput) => Promise<TResult>)(
    ctx,
    input,
  );

}
