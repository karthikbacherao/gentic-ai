/**
 * Resolves Firecrawl HTTP base URL for page ingest (scrape / discovery).
 *
 * Cluster DNS (`*.svc.cluster.local`) does not resolve on a laptop. A stale value
 * can still appear when:
 * - the shell exports FIRECRAWL_BASE_URL (overrides Next .env files), or
 * - Next/webpack cached an old value — restart dev server and remove `.next`.
 */

export const FIRECRAWL_LOCAL_DEV_DEFAULT = `http://localhost:3002`

export const FIRECRAWL_CLUSTER_DNS_PATTERN = /\.svc\.cluster\.local\b/i

function readConfiguredFirecrawlBaseUrl(): string {
  // Bracket access avoids Next.js inlining a stale literal at compile time.
  const raw = process.env[`FIRECRAWL_BASE_URL`]?.trim()
  return (raw || FIRECRAWL_LOCAL_DEV_DEFAULT).replace(/\/+$/, ``)
}

function runningInsideKubernetes(): boolean {
  return Boolean(process.env[`KUBERNETES_SERVICE_HOST`]?.trim())
}

/**
 * @returns Normalized Firecrawl base URL without trailing slash.
 */
export function resolveFirecrawlBaseUrl(): string {
  const configured = readConfiguredFirecrawlBaseUrl()
  const isClusterDns = FIRECRAWL_CLUSTER_DNS_PATTERN.test(configured)

  if (isClusterDns && !runningInsideKubernetes()) {
    console.warn(
      `[firecrawl] FIRECRAWL_BASE_URL=${configured} (from process.env, not .env files alone) ` +
        `is in-cluster DNS and unreachable on localhost; using ${FIRECRAWL_LOCAL_DEV_DEFAULT}. ` +
        `Run: unset FIRECRAWL_BASE_URL && rm -rf apps/knowledge-source/.next && restart npm run dev:server`,
    )
    return FIRECRAWL_LOCAL_DEV_DEFAULT
  }

  return configured
}

/** Logs raw vs resolved URL (for local debugging). */
export function logFirecrawlBaseUrlResolution(): void {
  const raw = process.env[`FIRECRAWL_BASE_URL`] ?? `(unset)`
  const resolved = resolveFirecrawlBaseUrl()
  console.log(
    `[firecrawl] FIRECRAWL_BASE_URL env=${raw} resolved=${resolved} inCluster=${runningInsideKubernetes()}`,
  )
}
