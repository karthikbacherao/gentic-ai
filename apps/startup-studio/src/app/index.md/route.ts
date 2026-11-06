import { NextResponse } from 'next/server';
import { launchOsHomepageMarkdown } from '@/cms/launchos-seo';
import { absoluteUrl } from '@/lib/seo/site';

/** Markdown homepage mirror for agents that prefer text/markdown discovery. */
export async function GET() {
  const body = `${launchOsHomepageMarkdown}

Canonical URL: ${absoluteUrl('/')}
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      Vary: 'Accept, Accept-Encoding',
    },
  });
}
