/**
 * Lightweight stage timing for KaaS / knowledge-graph query paths.
 * Set KNOWLEDGE_QUERY_PERF_LOG=false to disable.
 */

export type QueryPerfStage = {
  stage: string
  ms: number
  cumulativeMs: number
}

export type QueryPerfTrace = {
  mark: (stage: string) => void
  flush: (meta: Record<string, unknown>) => void
  stages: () => QueryPerfStage[]
  totalMs: () => number
}

export function isQueryPerfLogEnabled(): boolean {
  return process.env.KNOWLEDGE_QUERY_PERF_LOG?.trim() !== `false`
}

export type CreateQueryPerfTraceOptions = {
  /** Log prefix tag, e.g. `google-genai-perf` (default: `kaas-query-perf`). */
  label?: string
}

export function createQueryPerfTrace(
  options?: CreateQueryPerfTraceOptions,
): QueryPerfTrace {
  const label = options?.label ?? `kaas-query-perf`
  const started = Date.now()
  let last = started
  const marks: QueryPerfStage[] = []

  return {
    mark(stage: string) {
      const now = Date.now()
      marks.push({
        stage,
        ms: now - last,
        cumulativeMs: now - started,
      })
      last = now
    },
    stages: () => [...marks],
    totalMs: () => Date.now() - started,
    flush(meta: Record<string, unknown>) {
      if (!isQueryPerfLogEnabled()) {
        return
      }
      console.info(
        `[${label}] ${JSON.stringify({
          ...meta,
          totalMs: Date.now() - started,
          stages: marks,
        })}`,
      )
    },
  }
}
