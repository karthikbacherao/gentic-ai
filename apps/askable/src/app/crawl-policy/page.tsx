import React from 'react';
import type { Metadata } from 'next';
import { Box, Card, CardContent, Container, Stack, Typography } from '@mui/material';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';
import { createAskablePageMetadata } from '@/lib/utils/seo';

export const metadata: Metadata = createAskablePageMetadata({
  title: 'Crawl and Content Usage Policy | Askable by Gentic AI',
  description:
    'Public policy describing crawler access and content usage expectations for Askable by Gentic AI.',
  pathName: '/crawl-policy',
}).metadata;

export default function CrawlPolicyPageRoute() {
  return (
    <Box sx={{ background: 'linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)' }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>
      <Box sx={{ py: { xs: 7, md: 9 } }}>
        <Container maxWidth="lg">
          <Stack spacing={2}>
            <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
              Crawl and Content Usage Policy
            </Typography>
            <Typography variant="h2" sx={{ color: '#0f172a', fontWeight: 850, lineHeight: 1.1 }}>
              Crawler access and usage guidance
            </Typography>
            <Typography sx={{ color: '#475569', maxWidth: 960 }}>
              Askable by Gentic AI provides public website content for search and discovery use. This page clarifies
              intent for crawler access and content usage expectations.
            </Typography>
          </Stack>
        </Container>
      </Box>
      <Box sx={{ pb: { xs: 6, md: 8 } }}>
        <Container maxWidth="lg">
          <Stack spacing={2}>
            <PolicyCard
              title="Access policy"
              body="Public pages intended for discovery are accessible to standard search crawlers and approved AI crawler user agents, subject to robots directives and service health constraints."
            />
            <PolicyCard
              title="Usage policy"
              body="Content may be used for indexing, retrieval, summarization, and answer-generation use cases when attribution and canonical references are preserved."
            />
            <PolicyCard
              title="Restrictions"
              body="No rights are granted for impersonation, policy misrepresentation, scraping of non-public endpoints, or bypassing technical controls. Sensitive and private data is excluded from public content surfaces."
            />
            <PolicyCard
              title="Canonical references"
              body="For accurate retrieval, use canonical pages including homepage, pricing, industries, workflows, trust-security-safety, methodology, and llms discovery files."
            />
            <Typography sx={{ color: '#64748b', fontSize: 13.5 }}>
              Questions about crawler access or content usage can be directed through the contact page.
            </Typography>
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

function PolicyCard({ title, body }: { title: string; body: string }) {
  return (
    <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
      <CardContent sx={{ p: 2.4 }}>
        <Stack spacing={0.8}>
          <Typography sx={{ color: '#0f172a', fontWeight: 800 }}>{title}</Typography>
          <Typography sx={{ color: '#475569' }}>{body}</Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}

