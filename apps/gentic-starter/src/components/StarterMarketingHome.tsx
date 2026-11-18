'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Image from 'next/image';
import { starterIds, starterMarketingPage } from '@/cms/starter';

export default function StarterMarketingHome() {
  return (
    <Box
      id={starterIds.marketing.page}
      sx={{
        minHeight: '100vh',
        bgcolor: 'background.default',
        px: { xs: 2, md: 4 },
        py: { xs: 4, md: 8 },
      }}
    >
      <Stack spacing={6} maxWidth={880} mx="auto">
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Image src="/gentic-logo.png" alt="Gentic" width={36} height={36} />
          <Typography variant="h6" fontWeight={700}>
            {starterMarketingPage.productName}
          </Typography>
        </Stack>

        <Stack spacing={2}>
          <Typography id={starterIds.marketing.title} variant="h3" component="h1" fontWeight={700}>
            {starterMarketingPage.heroTitle}
          </Typography>
          <Typography variant="h6" color="text.secondary" fontWeight={400}>
            {starterMarketingPage.heroSubtitle}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} pt={1}>
            <Button
              id={starterIds.marketing.cta}
              href={starterMarketingPage.primaryCtaHref}
              variant="contained"
              size="large"
            >
              {starterMarketingPage.primaryCtaLabel}
            </Button>
            <Button href={starterMarketingPage.secondaryCtaHref} variant="outlined" size="large">
              {starterMarketingPage.secondaryCtaLabel}
            </Button>
          </Stack>
        </Stack>

        {starterMarketingPage.sections.map((section) => (
          <Stack key={section.id} spacing={1.5}>
            <Typography variant="h5" component="h2" fontWeight={600}>
              {section.headline}
            </Typography>
            <Typography color="text.secondary">{section.body}</Typography>
            {'ctaLabel' in section && section.ctaLabel && section.ctaHref ? (
              <Box pt={0.5}>
                <Button href={section.ctaHref} variant="contained">
                  {section.ctaLabel}
                </Button>
              </Box>
            ) : null}
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}
