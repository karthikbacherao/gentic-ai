import { NextResponse } from 'next/server';

const BASE_URL = 'https://askable.gentic.in';

export async function GET() {
  const now = new Date().toUTCString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
<title>Askable by Gentic AI Site Feed</title>
<link>${BASE_URL}</link>
<description>Feed index for Askable blog and changelog updates.</description>
<language>en-us</language>
<item>
<title>Askable Blog RSS Feed</title>
<link>${BASE_URL}/blog/rss.xml</link>
<guid>${BASE_URL}/blog/rss.xml</guid>
<pubDate>${now}</pubDate>
<description>Knowledge center and blog discovery feed.</description>
</item>
<item>
<title>Askable Changelog RSS Feed</title>
<link>${BASE_URL}/changelog/rss.xml</link>
<guid>${BASE_URL}/changelog/rss.xml</guid>
<pubDate>${now}</pubDate>
<description>Product and SEO change updates feed.</description>
</item>
</channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=1800',
    },
  });
}

