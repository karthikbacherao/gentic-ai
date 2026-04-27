import React from 'react';
import type { Metadata } from 'next';
import { Box, Button, Card, CardContent, Chip, Container, Stack, Typography } from '@mui/material';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';
import { askableSeoLandingPages } from '@/cms/askable-seo-landing-pages';
import { createAskablePageMetadata, getAskableServiceSchema } from '@/lib/utils/seo';

const content = askableSeoLandingPages.localization;
const current = content.hindi;

const localizedAlternates: Metadata['alternates'] = {
  canonical: 'https://askable.gentic.in/hi',
  languages: {
    en: 'https://askable.gentic.in',
    hi: 'https://askable.gentic.in/hi',
    mr: 'https://askable.gentic.in/mr',
    ta: 'https://askable.gentic.in/ta',
    'x-default': 'https://askable.gentic.in',
  },
};

export const metadata: Metadata = {
  ...createAskablePageMetadata(
    {
      title: 'Hindi Voice AI Agent | Askable by Gentic AI',
      description:
        'Launch a Hindi Voice AI Agent for support, sales, and lead qualification across telephony and website channels.',
      pathName: '/hi',
    },
    {
      additionalSchemas: [
        getAskableServiceSchema({
          name: 'Hindi Voice AI Agent',
          description: 'Hindi multilingual voice AI agent for support, sales, and lead qualification workflows.',
          areaServed: 'IN',
          urlPath: '/hi',
        }),
      ],
    }
  ).metadata,
  alternates: localizedAlternates,
};

export default function HindiVoiceAgentPageRoute() {
  return (
    <Box sx={{ background: 'linear-gradient(180deg, #fff7ed 0%, #ffffff 55%)' }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>
      <Box sx={{ py: { xs: 7, md: 9 } }}>
        <Container maxWidth="lg">
          <Stack spacing={2}>
            <Typography variant="overline" sx={{ color: '#9a3412', letterSpacing: 1.2, fontWeight: 700 }}>
              {current.localeLabel}
            </Typography>
            <Typography variant="h2" sx={{ color: '#7c2d12', fontWeight: 850, lineHeight: 1.1 }}>
              {current.heroTitle}
            </Typography>
            <Typography sx={{ color: '#475569', maxWidth: 920 }}>{current.heroSubtitle}</Typography>
          </Stack>
        </Container>
      </Box>

      <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: '#ffffff' }}>
        <Container maxWidth="lg">
          <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack spacing={1.2}>
                <Typography variant="h4" sx={{ color: '#0f172a', fontWeight: 800 }}>
                  {content.sectionsTitle}
                </Typography>
                <Typography sx={{ color: '#475569' }}>{content.sectionsSubtitle}</Typography>
                <Typography sx={{ color: '#475569' }}>
                  Also available in Marathi and Tamil to expand regional market coverage.
                </Typography>
                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
                  <Typography sx={{ color: '#0f172a', fontWeight: 700 }}>{content.localeLinksLabel}:</Typography>
                  <Chip label="English" component="a" href="/" clickable sx={{ borderRadius: 2 }} />
                  <Chip label="Marathi" component="a" href={content.marathi.route} clickable sx={{ borderRadius: 2 }} />
                  <Chip label="Tamil" component="a" href={content.tamil.route} clickable sx={{ borderRadius: 2 }} />
                </Stack>
                <Button href={content.ctaHref} variant="contained" sx={{ textTransform: 'none', width: 'fit-content' }}>
                  {content.ctaLabel}
                </Button>
              </Stack>
            </CardContent>
          </Card>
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

