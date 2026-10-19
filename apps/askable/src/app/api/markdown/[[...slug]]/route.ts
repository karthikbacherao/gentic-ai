import { NextResponse } from 'next/server';
import { markdownResponseHeaders } from '@/lib/agentic/accept-negotiation';
import { getAgentNotFoundMarkdown } from '@/lib/agentic/not-found-body';
import { getMarkdownForPath } from '@/cms/askable-homepage-markdown';

type RouteParams = { params: Promise<{ slug?: string[] }> };

function pathnameFromSlug(slug?: string[]): string {
  if (!slug || slug.length === 0) return '/';
  return `/${slug.join('/')}`;
}

export async function GET(_req: Request, { params }: RouteParams) {
  const { slug } = await params;
  const pathname = pathnameFromSlug(slug);
  const body = getMarkdownForPath(pathname);

  if (!body) {
    return new NextResponse(getAgentNotFoundMarkdown(pathname), {
      status: 404,
      headers: markdownResponseHeaders({
        'Cache-Control': 'public, max-age=60',
      }),
    });
  }

  return new NextResponse(body, {
    status: 200,
    headers: markdownResponseHeaders(),
  });
}
