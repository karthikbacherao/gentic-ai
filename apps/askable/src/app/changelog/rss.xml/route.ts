import { NextResponse } from 'next/server';
import { askableChangelogEntries } from '@/cms/askable-changelog';

const BASE_URL = 'https://askable.gentic.in';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const itemsXml = askableChangelogEntries
    .map((entry) => {
      const link = `${BASE_URL}${entry.href}`;
      return `<item>
<title>${escapeXml(entry.title)}</title>
<link>${escapeXml(link)}</link>
<guid>${escapeXml(`${BASE_URL}/changelog#${entry.id}`)}</guid>
<pubDate>${new Date(entry.date).toUTCString()}</pubDate>
<description>${escapeXml(entry.summary)}</description>
</item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
<title>Askable by Gentic AI Changelog</title>
<link>${BASE_URL}/changelog</link>
<description>Product and SEO release highlights from Askable by Gentic AI.</description>
<language>en-us</language>
${itemsXml}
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

