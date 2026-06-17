import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  DEMO_ROUTE_PREFIXES,
  isDemoRoutePath,
  isLegacyDbOpsPath,
  isProdOperatorHost,
} from '@/lib/gentic/prod-operator-host';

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

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get('host') ?? '';

  if (isProdOperatorHost(host)) {
    if (isDemoRoutePath(pathname) || isLegacyDbOpsPath(pathname)) {
      if (isLegacyDbOpsPath(pathname)) {
        return NextResponse.json(
          {
            success: false,
            error: 'Legacy database API is disabled on the operator console. Use /api/gentic/admin/*.',
          },
          { status: 410 },
        );
      }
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

// Re-export for tests / documentation
export { DEMO_ROUTE_PREFIXES };
