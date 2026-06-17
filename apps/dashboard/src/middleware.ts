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

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const agentRoute = pathname.match(/^\/ai-agent\/([^/]+)$/);

  if (agentRoute && !STATIC_AI_AGENT_SEGMENTS.has(agentRoute[1])) {
    return NextResponse.redirect(new URL(`/agents/${agentRoute[1]}`, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/ai-agent/:segment'],
};
