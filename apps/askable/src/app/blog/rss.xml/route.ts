import { NextResponse } from 'next/server';

const BASE_URL = 'https://askable.gentic.in';
const SOURCE_URL = 'https://www.gentic.in/blog?filter=askable';

export async function GET() {
  const now = new Date().toUTCString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
<title>Askable by Gentic AI Blog Feed</title>
<link>${BASE_URL}/blog</link>
<description>Voice AI knowledge center updates curated for Askable.</description>
<language>en-us</language>
<item>
<title>Askable Voice AI Knowledge Center</title>
<link>${BASE_URL}/blog</link>
<guid>${BASE_URL}/blog</guid>
<pubDate>${now}</pubDate>
<description>Latest Askable-related articles sourced from Gentic blog filter.</description>
<source url="${SOURCE_URL}">Gentic Blog Askable Filter</source>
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

