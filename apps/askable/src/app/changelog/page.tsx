import React from 'react';
import type { Metadata } from 'next';
import { Box, Button, Card, CardContent, Container, Stack, Typography } from '@mui/material';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';
import { askableChangelogEntries, askableChangelogMeta } from '@/cms/askable-changelog';
import { createAskablePageMetadata } from '@/lib/utils/seo';

export const metadata: Metadata = createAskablePageMetadata({
  title: 'Product Changelog | Askable by Gentic AI',
  description:
    'Follow release highlights, SEO updates, and platform improvements across Askable by Gentic AI.',
  pathName: '/changelog',
}).metadata;

export default function ChangelogPageRoute() {
  return (
    <Box sx={{ background: 'linear-gradient(180deg, #f8fafc 0%, #eef2ff 54%, #f8fafc 100%)' }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>

      <Box sx={{ minHeight: '100vh', py: { xs: 7, md: 9 } }}>
        <Container maxWidth="lg">
          <Stack spacing={2.5} sx={{ mb: 3 }}>
            <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
              Changelog
            </Typography>
            <Typography variant="h2" sx={{ fontWeight: 850, color: '#0f172a', lineHeight: 1.1 }}>
              {askableChangelogMeta.title}
            </Typography>
            <Typography sx={{ color: '#475569', maxWidth: 960 }}>{askableChangelogMeta.subtitle}</Typography>
            <Button href="/changelog/rss.xml" variant="text" sx={{ textTransform: 'none', width: 'fit-content', px: 0 }}>
              Subscribe via RSS
            </Button>
          </Stack>

          <Stack spacing={2}>
            {askableChangelogEntries.map((entry) => (
              <Card key={entry.id} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
                <CardContent sx={{ p: 2.4 }}>
                  <Stack spacing={1.1}>
                    <Typography sx={{ color: '#64748b', fontSize: 13 }}>{entry.date}</Typography>
                    <Typography sx={{ color: '#0f172a', fontWeight: 800 }}>{entry.title}</Typography>
                    <Typography sx={{ color: '#475569' }}>{entry.summary}</Typography>
                    <Button href={entry.href} variant="text" sx={{ textTransform: 'none', width: 'fit-content', px: 0 }}>
                      Open related page
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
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

