import React from 'react';
import type { Metadata } from 'next';
import { Box, Button, Card, CardContent, Container, Stack, Typography } from '@mui/material';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';
import { createAskablePageMetadata } from '@/lib/utils/seo';

const BLOG_SOURCE_URL = 'https://www.gentic.in/blog?filter=askable';

type BlogItem = {
  title: string;
  href: string;
};

export const metadata: Metadata = createAskablePageMetadata(
  {
    title: 'Voice AI Knowledge Center | Askable by Gentic AI',
    description:
      'Explore Askable by Gentic AI insights on voice AI ROI, operations, security, and industry use cases from the Voice AI Knowledge Center.',
    pathName: '/blog',
  },
  {}
).metadata;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function stripHtml(input: string): string {
  return input.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

async function fetchBlogItems(): Promise<BlogItem[]> {
  try {
    const response = await fetch(BLOG_SOURCE_URL, {
      next: { revalidate: 1800 },
      headers: {
        'User-Agent': 'AskableBlogFetcher/1.0',
      },
    });

    if (!response.ok) return [];

    const html = await response.text();
    const anchorPattern = /<a[^>]*href=["'](https?:\/\/www\.gentic\.in\/blog\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    const dedupe = new Set<string>();
    const items: BlogItem[] = [];

    let match: RegExpExecArray | null;
    while ((match = anchorPattern.exec(html)) !== null && items.length < 12) {
      const href = match[1];
      const rawText = match[2];
      const title = stripHtml(decodeHtmlEntities(rawText));

      if (!href || !title) continue;
      if (title.length < 10) continue;
      if (dedupe.has(href)) continue;

      dedupe.add(href);
      items.push({ title, href });
    }

    return items;
  } catch {
    return [];
  }
}

export default async function BlogPageRoute() {
  const items = await fetchBlogItems();

  return (
    <Box sx={{ background: 'linear-gradient(180deg, #f3f7ff 0%, #e9f0ff 52%, #f4f8ff 100%)' }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>

      <Box sx={{ minHeight: '100vh', py: { xs: 7, md: 9 } }}>
        <Container maxWidth="lg">
          <Stack spacing={2.5} sx={{ mb: 3 }}>
            <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
              Voice AI Knowledge Center
            </Typography>
            <Typography variant="h2" sx={{ fontWeight: 850, color: '#0f172a', lineHeight: 1.1 }}>
              Askable by Gentic AI blog insights
            </Typography>
            <Typography sx={{ color: '#475569', maxWidth: 960 }}>
              Curated voice AI articles focused on ROI, security, operations, and industry workflows. Content is
              fetched from the Gentic blog feed filtered for Askable topics.
            </Typography>
          </Stack>

          {items.length > 0 ? (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
                gap: 2,
              }}
            >
              {items.map((item) => (
                <Card key={item.href} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
                  <CardContent sx={{ p: 2.4 }}>
                    <Stack spacing={1.2}>
                      <Typography sx={{ color: '#0f172a', fontWeight: 800 }}>{item.title}</Typography>
                      <Button
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="text"
                        sx={{ textTransform: 'none', alignSelf: 'flex-start', px: 0, fontWeight: 700 }}
                      >
                        Read article
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Box>
          ) : (
            <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
              <CardContent sx={{ p: 2.6 }}>
                <Stack spacing={1.3}>
                  <Typography sx={{ color: '#0f172a', fontWeight: 800 }}>
                    Askable blog feed is temporarily unavailable
                  </Typography>
                  <Typography sx={{ color: '#475569' }}>
                    Please use the direct blog link while we refresh the feed.
                  </Typography>
                  <Button
                    href={BLOG_SOURCE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="contained"
                    sx={{ textTransform: 'none', width: 'fit-content' }}
                  >
                    Open Askable blog feed
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          )}
        </Container>
      </Box>

      <HomepageV3Footer
        columns={askableHomepageV3Nav.megaMenu}
        brandLabel={askableHomepageV3Nav.brandLabel}
        brandSubscript={askableHomepageV3Nav.brandSubscript}
        links={askableHomepageV3Footer}
      />
    </Box>
  );
}
