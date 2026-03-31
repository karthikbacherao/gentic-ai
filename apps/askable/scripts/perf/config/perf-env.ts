/**
 * AS-PERF-3-9: resolved env for perf runs (URLs, sample counts, Exotel probe params).
 */

export function getPerfBaseUrl(): string {
  const raw =
    process.env.ASKABLE_PERF_BASE_URL ||
    process.env.PLAYWRIGHT_TEST_BASE_URL ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000');
  return raw.replace(/\/$/, '');
}

export function getPerfOrigin(): string {
  return (
    process.env.ASKABLE_PERF_ORIGIN ||
    process.env.PLAYWRIGHT_TEST_ORIGIN ||
    getPerfBaseUrl()
  ).replace(/\/$/, '');
}

export function getSampleCount(): number {
  const n = Number.parseInt(process.env.ASKABLE_PERF_SAMPLE_COUNT ?? '3', 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 50) : 3;
}

export function getPerfSiteId(): string {
  return process.env.ASKABLE_PERF_SITE_ID || 'askable-homepage';
}

export function getExotelProbeParams(): {
  from: string;
  to: string;
  siteId: string;
} {
  return {
    from: process.env.ASKABLE_PERF_EXOTEL_FROM || '+15550000001',
    to: process.env.ASKABLE_PERF_EXOTEL_TO || '+15550000002',
    siteId: process.env.ASKABLE_PERF_EXOTEL_SITE_ID || getPerfSiteId(),
  };
}

/** Per HTTP probe request; avoids hanging forever when the server is down or a route blocks. */
export function getFetchTimeoutMs(): number {
  const n = Number.parseInt(
    process.env.ASKABLE_PERF_FETCH_TIMEOUT_MS ?? '12000',
    10
  );
  return Number.isFinite(n) && n >= 1000 ? Math.min(n, 120_000) : 12_000;
}

/** Per WebSocket connect attempt (defaults with HTTP; long values feel “stuck”). */
export function getWsConnectTimeoutMs(): number {
  const n = Number.parseInt(
    process.env.ASKABLE_PERF_WS_CONNECT_TIMEOUT_MS ?? '12000',
    10
  );
  return Number.isFinite(n) && n >= 1000 ? Math.min(n, 120_000) : 12_000;
}

export function shouldSkipHttpProbes(): boolean {
  return process.env.ASKABLE_PERF_SKIP_HTTP === '1';
}
