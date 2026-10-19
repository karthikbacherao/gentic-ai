import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Box, Card, CardContent, Container, Stack, Typography } from '@mui/material';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';
import { createAskablePageMetadata } from '@/lib/utils/seo';
import { AGENT_DISCOVERY_PATHS } from '@/lib/agentic/constants';

type DeveloperPageShellProps = {
  title: string;
  description: string;
  pathName: string;
  heading: string;
  children: React.ReactNode;
};

export function createDeveloperMetadata(title: string, description: string, pathName: string): Metadata {
  return createAskablePageMetadata({ title, description, pathName }).metadata;
}

export default function DeveloperPageShell({
  title,
  description,
  pathName: _pathName,
  heading,
  children,
}: DeveloperPageShellProps) {
  return (
    <Box sx={{ background: 'linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)', minHeight: '100vh' }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>
      <Box sx={{ py: { xs: 6, md: 8 } }}>
        <Container maxWidth="lg">
          <Stack spacing={2} sx={{ mb: 3 }}>
            <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
              Askable by Gentic AI — Developer Resources
            </Typography>
            <Typography component="h1" variant="h3" sx={{ color: '#0f172a', fontWeight: 850, lineHeight: 1.1 }}>
              {heading}
            </Typography>
            <Typography sx={{ color: '#475569', maxWidth: 900 }}>{description}</Typography>
            <Typography sx={{ color: '#64748b', fontSize: 14 }}>
              Related: <Link href={AGENT_DISCOVERY_PATHS.developers}>Developer index</Link>
              {' · '}
              <Link href={AGENT_DISCOVERY_PATHS.openapiJson}>OpenAPI</Link>
              {' · '}
              <Link href={AGENT_DISCOVERY_PATHS.llmsTxt}>llms.txt</Link>
              {' · '}
              <Link href={AGENT_DISCOVERY_PATHS.wellKnownMcp}>MCP discovery</Link>
            </Typography>
          </Stack>
          {children}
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

export function DocCard({
  title,
  body,
  href,
  external = false,
}: {
  title: string;
  body: string;
  href?: string;
  external?: boolean;
}) {
  const titleNode = !href ? (
    title
  ) : external ? (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {title}
    </a>
  ) : (
    <Link href={href}>{title}</Link>
  );

  return (
    <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
      <CardContent sx={{ p: 2.4 }}>
        <Stack spacing={0.8}>
          <Typography component="h2" sx={{ color: '#0f172a', fontWeight: 800 }}>
            {titleNode}
          </Typography>
          <Typography sx={{ color: '#475569' }}>{body}</Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
