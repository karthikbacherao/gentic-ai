import React from 'react';
import type { Metadata } from 'next';
import { Box, Button, Card, CardContent, Container, Stack, Typography } from '@mui/material';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';
import { askableSeoLandingPages } from '@/cms/askable-seo-landing-pages';
import { createAskablePageMetadata, getAskableServiceSchema } from '@/lib/utils/seo';

const content = askableSeoLandingPages.multiAgentWorkflows;

export const metadata: Metadata = createAskablePageMetadata(
  {
    title: 'Multi-Agent Voice AI Workflows | Askable by Gentic AI',
    description:
      'Design collaborative workflows where reception, customer support, and lead qualification voice agents work together with governed handoffs.',
    pathName: '/multi-agent-workflows',
  },
  {
    additionalSchemas: [
      getAskableServiceSchema({
        name: 'Multi-Agent Workflow Voice AI Platform',
        description:
          'Collaborative reception, support, and lead qualification voice agents with shared context and controlled handoffs.',
        areaServed: 'Global',
        urlPath: '/multi-agent-workflows',
      }),
    ],
  }
).metadata;

export default function MultiAgentWorkflowsPageRoute() {
  return (
    <Box sx={{ background: 'linear-gradient(180deg, #eef2ff 0%, #ffffff 50%)' }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>

      <Box sx={{ py: { xs: 7, md: 9 } }}>
        <Container maxWidth="lg">
          <Stack spacing={2}>
            <Typography variant="overline" sx={{ color: '#4c1d95', letterSpacing: 1.2, fontWeight: 700 }}>
              {content.overline}
            </Typography>
            <Typography variant="h2" sx={{ fontWeight: 850, color: '#1e1b4b', lineHeight: 1.1 }}>
              {content.title}
            </Typography>
            <Typography sx={{ color: '#475569', maxWidth: 950 }}>{content.subtitle}</Typography>
          </Stack>
        </Container>
      </Box>

      <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: '#ffffff' }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
            {content.workflowCards.map((card) => (
              <Card key={card.title} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack spacing={1.1}>
                    <Typography sx={{ fontWeight: 800, color: '#0f172a' }}>{card.title}</Typography>
                    <Typography sx={{ color: '#475569' }}>{card.description}</Typography>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Box>
        </Container>
      </Box>

      <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: '#f8fafc' }}>
        <Container maxWidth="lg">
          <Stack spacing={2}>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a' }}>
              {content.architectureTitle}
            </Typography>
            {content.architecturePoints.map((point) => (
              <Typography key={point} sx={{ color: '#475569' }}>
                - {point}
              </Typography>
            ))}
            <Button href={content.ctaHref} variant="contained" sx={{ textTransform: 'none', width: 'fit-content', mt: 1 }}>
              {content.ctaLabel}
            </Button>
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

