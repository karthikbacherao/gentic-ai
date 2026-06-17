import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const STATIC_AI_AGENT_SEGMENTS = new Set([
  'agents',
  'create-agent',
  'knowledge',
  'workflows',
  'analytics',
  'preview',
  'integrations',
  'security',
  'billing',
  'settings',
  'support',
  'templates',
  'compliance',
  'demo',
]);

const DEMO_ROUTE_PREFIXES = [
  '/website-agent',
  '/regulatory-compliance',
  '/bpo-dashboard',
  '/askable',
  '/ai-agent/demo',
];

const PROD_OPERATOR_HOSTS = new Set(['app.gentic.in', 'www.app.gentic.in']);

function isProdOperatorHost(host: string): boolean {
  const normalized = host.split(':')[0]?.toLowerCase() ?? '';
  if (PROD_OPERATOR_HOSTS.has(normalized)) return true;
  const configured = process.env.GENTIC_OPERATOR_PROD_HOST?.toLowerCase();
  return Boolean(configured && configured === normalized);
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get('host') ?? '';

  if (isProdOperatorHost(host)) {
    const blocked = DEMO_ROUTE_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );
    if (blocked) {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  const agentRoute = pathname.match(/^\/ai-agent\/([^/]+)$/);
  if (agentRoute && !STATIC_AI_AGENT_SEGMENTS.has(agentRoute[1])) {
    return NextResponse.redirect(new URL(`/agents/${agentRoute[1]}`, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
