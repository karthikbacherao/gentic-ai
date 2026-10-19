import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { appendVaryAccept, preferredType } from '@/lib/agentic/accept-negotiation';
import { isAiAgentUserAgent } from '@/lib/agentic/ai-crawlers';

/**
 * Content negotiation + AI crawler reachability headers.
 * Never 406 the homepage for Accept: application/json — fall back to HTML.
 */
export function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  const userAgent = req.headers.get('user-agent');
  const isAiAgent = isAiAgentUserAgent(userAgent);

  // Explicit .md sibling URLs always serve Markdown.
  if (pathname.endsWith('.md')) {
    const url = req.nextUrl.clone();
    const withoutMd = pathname.slice(0, -3) || '/';
    url.pathname = `/api/markdown${withoutMd === '/' ? '' : withoutMd}`;
    if (url.pathname === '/api/markdown') {
      url.pathname = '/api/markdown/';
    }
    const rewritten = NextResponse.rewrite(url);
    appendVaryAccept(rewritten.headers);
    applyAgentReachabilityHeaders(rewritten.headers, isAiAgent);
    return rewritten;
  }

  const acceptHeader = req.headers.get('accept');
  const chosen = preferredType(acceptHeader);

  if (chosen === 'text/markdown') {
    const url = req.nextUrl.clone();
    url.pathname = pathname === '/' ? '/api/markdown/' : `/api/markdown${pathname}`;
    const rewritten = NextResponse.rewrite(url);
    appendVaryAccept(rewritten.headers);
    applyAgentReachabilityHeaders(rewritten.headers, isAiAgent);
    return rewritten;
  }

  // Only when HTML and markdown are both explicitly q=0.
  if (chosen === null && acceptHeader) {
    return new NextResponse('Not Acceptable\n\nAvailable: text/html, text/markdown\n', {
      status: 406,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        Vary: 'Accept, Accept-Encoding',
        ...agentReachabilityHeaderRecord(isAiAgent),
      },
    });
  }

  const res = NextResponse.next();
  appendVaryAccept(res.headers);
  applyAgentReachabilityHeaders(res.headers, isAiAgent);
  return res;
}

function agentReachabilityHeaderRecord(isAiAgent: boolean): Record<string, string> {
  if (!isAiAgent) return {};
  return {
    // Signal to CDNs / WAFs / auditors that this response is intentionally served to AI agents.
    'X-Robots-Tag': 'all',
    'X-Askable-Agent-Access': 'allow',
    'Cache-Control': 'public, max-age=60, s-maxage=60',
  };
}

function applyAgentReachabilityHeaders(headers: Headers, isAiAgent: boolean): void {
  const record = agentReachabilityHeaderRecord(isAiAgent);
  for (const [key, value] of Object.entries(record)) {
    // Do not override Cache-Control on markdown responses that already set a longer TTL.
    if (key === 'Cache-Control' && headers.has('Cache-Control')) continue;
    headers.set(key, value);
  }
}

export const config = {
  matcher: [
    /*
     * Negotiate HTML/Markdown for public pages. Skip Next internals, static assets,
     * and API routes (except via rewrite destination).
     */
    '/((?!api/|_next/|_vercel|.*\\..*).*)',
    '/',
  ],
};
