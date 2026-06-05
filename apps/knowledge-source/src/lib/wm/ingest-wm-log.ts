/**
 * Structured logging for WM ingest run-step (agent-runtime executor).
 */

export type WmStepDispatchLogContext = {
  instanceId: string
  stepId: string
  definitionKey: string
  tenantId: string
  ingestJobId?: string
  ingestArtifactId?: string
  userId?: string
}

export function wmStepDispatchContext(input: {
  tenantId: string
  userId?: string
  definitionKey: string
  stepId: string
  instanceId: string
  inputPayloadJson?: Record<string, unknown>
}): WmStepDispatchLogContext {
  const p = input.inputPayloadJson ?? {}
  return {
    tenantId: input.tenantId,
    userId: input.userId,
    definitionKey: input.definitionKey,
    stepId: input.stepId,
    instanceId: input.instanceId,
    ingestJobId:
      typeof p.ingestJobId === `string` ? p.ingestJobId : undefined,
    ingestArtifactId:
      typeof p.ingestArtifactId === `string` ? p.ingestArtifactId : undefined,
  }
}

/**
 * Unwraps Error.cause chains (Undici often surfaces only "fetch failed" on the outer error).
 */
export function formatErrorChain(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error)
  }

  const parts: string[] = []
  let cur: Error | undefined = error
  let depth = 0
  while (cur && depth < 6) {
    const name = cur.name && cur.name !== `Error` ? `${cur.name}: ` : ``
    parts.push(`${name}${cur.message}`)
    const next: unknown = cur.cause
    cur = next instanceof Error ? next : undefined
    depth += 1
  }
  return parts.join(` <- `)
}

export function logWmStepFailure(
  label: string,
  ctx: WmStepDispatchLogContext,
  detail: { code?: string; message: string; error?: unknown },
): void {
  const suffix =
    detail.error !== undefined
      ? formatErrorChain(detail.error)
      : detail.message

  console.error(
    `[ingest-wm] ${label}`,
    JSON.stringify({
      ...ctx,
      code: detail.code,
      message: detail.message,
      errorChain: suffix !== detail.message ? suffix : undefined,
    }),
  )

  if (detail.error instanceof Error && detail.error.stack) {
    console.error(detail.error.stack)
  }
}

export function logWmStepHeal(
  message: string,
  ctx: WmStepDispatchLogContext,
  extra?: Record<string, unknown>,
): void {
  console.warn(
    `[ingest-wm] ${message}`,
    JSON.stringify({ ...ctx, ...extra }),
  )
}
