const PROD_OPERATOR_HOSTS = new Set(['app.gentic.in', 'www.app.gentic.in']);

/** True when the request host is the Gentic operator production console. */
export function isProdOperatorHost(host: string): boolean {
  const normalized = host.split(':')[0]?.toLowerCase() ?? '';
  if (PROD_OPERATOR_HOSTS.has(normalized)) return true;
  const configured = process.env.GENTIC_OPERATOR_PROD_HOST?.toLowerCase();
  return Boolean(configured && configured === normalized);
}

export const DEMO_ROUTE_PREFIXES = [
  '/website-agent',
  '/regulatory-compliance',
  '/bpo-dashboard',
  '/askable',
  '/ai-agent/demo',
] as const;

export function isDemoRoutePath(pathname: string): boolean {
  return DEMO_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/** Legacy WA* API — disabled on operator production host (Sprint 10). */
export function isLegacyDbOpsPath(pathname: string): boolean {
  return pathname === '/api/db/ops' || pathname.startsWith('/api/db/ops/');
}
