import React from 'react';
import type { Metadata } from 'next';
import { Box, Button, Card, CardContent, Container, Stack, Typography } from '@mui/material';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';
import { askableEvidencePages } from '@/cms/askable-evidence-pages';
import { createAskablePageMetadata, getAskableServiceSchema } from '@/lib/utils/seo';

const content = askableEvidencePages.trustSecuritySafety;

export const metadata: Metadata = createAskablePageMetadata(
  {
    title: 'Trust, Security and Safety | Askable by Gentic AI',
    description:
      'Review Askable by Gentic AI priorities for security, responsible AI, and privacy across high-stakes voice workflows.',
    pathName: '/trust-security-safety',
  },
  {
    additionalSchemas: [
      getAskableServiceSchema({
        name: 'Trust, Security and Safety for Voice AI',
        description:
          'Security-first, responsible AI, and privacy-oriented governance for conversational voice AI workflows.',
        areaServed: 'Global',
        urlPath: '/trust-security-safety',
      }),
    ],
  }
).metadata;

export default function TrustSecuritySafetyPageRoute() {
  return (
    <Box sx={{ background: 'linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)' }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>
      <Box sx={{ py: { xs: 7, md: 9 } }}>
        <Container maxWidth="lg">
          <Stack spacing={2}>
            <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
              {content.overline}
            </Typography>
            <Typography variant="h2" sx={{ fontWeight: 850, color: '#0f172a', lineHeight: 1.1 }}>
              {content.title}
            </Typography>
            <Typography sx={{ color: '#475569', maxWidth: 950 }}>{content.subtitle}</Typography>
          </Stack>
        </Container>
      </Box>
      <Box sx={{ pb: { xs: 6, md: 8 } }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
            {content.pillars.map((item) => (
              <Card key={item.title} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack spacing={1}>
                    <Typography sx={{ color: '#0f172a', fontWeight: 800 }}>{item.title}</Typography>
                    <Typography sx={{ color: '#475569' }}>{item.description}</Typography>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Box>
          <Button href={content.ctaHref} variant="contained" sx={{ mt: 2.2, textTransform: 'none', fontWeight: 700 }}>
            {content.ctaLabel}
          </Button>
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

