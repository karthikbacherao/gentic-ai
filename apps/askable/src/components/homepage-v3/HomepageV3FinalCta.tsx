'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import NextLink from 'next/link';
import {
  Avatar,
  Box,
  Button,
  Container,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';

type FinalCtaCms = typeof import('@/cms/askable-homepage-v3').askableHomepageV3FinalCta;

export type HomepageV3FinalCtaProps = {
  content: FinalCtaCms;
};

export default function HomepageV3FinalCta({ content }: HomepageV3FinalCtaProps) {
  const router = useRouter();
  const [email, setEmail] = React.useState('');
  const [company, setCompany] = React.useState('');
  const [industry, setIndustry] = React.useState('');

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (email) q.set('email', email);
    if (company) q.set('company', company);
    if (industry) q.set('industry', industry);
    const qs = q.toString();
    router.push(qs ? `${content.formSubmitHref}?${qs}` : content.formSubmitHref);
  };

  return (
    <Box component="section" sx={{ pb: { xs: 6, md: 8 } }}>
      <Box
        sx={(theme) => ({
          py: { xs: 5, md: 7 },
          background: `linear-gradient(125deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 42%, ${theme.palette.secondary.main} 100%)`,
          color: 'common.white',
        })}
      >
        <Container maxWidth="md">
          <Stack spacing={2.5} alignItems="center" textAlign="center">
            <Typography variant="h2" sx={{ fontWeight: 900, letterSpacing: '-0.03em', fontSize: { xs: '1.75rem', sm: '2.35rem' } }}>
              {content.primaryTitle}
            </Typography>
            <Button
              component={NextLink}
              href={content.primaryCtaHref}
              variant="contained"
              size="large"
              sx={{
                bgcolor: 'common.white',
                color: 'primary.dark',
                textTransform: 'none',
                fontWeight: 900,
                px: 4,
                py: 1.5,
                fontSize: '1.05rem',
                boxShadow: `0 16px 40px ${alpha('#000', 0.25)}`,
                '&:hover': { bgcolor: alpha('#fff', 0.92) },
              }}
            >
              {content.primaryCtaLabel}
            </Button>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="md" sx={{ mt: -3, position: 'relative', zIndex: 1 }}>
        <Box
          component="form"
          onSubmit={handleBook}
          sx={{
            p: { xs: 2.5, md: 3 },
            borderRadius: 3,
            bgcolor: '#faf7f2',
            border: (theme) => `1px solid ${alpha(theme.palette.warning.dark, 0.12)}`,
            boxShadow: `0 12px 40px ${alpha('#0f172a', 0.08)}`,
          }}
        >
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems={{ md: 'center' }}>
            <Avatar
              sx={{
                width: 72,
                height: 72,
                fontSize: '1.75rem',
                fontWeight: 900,
                bgcolor: 'primary.main',
                color: 'common.white',
                flexShrink: 0,
              }}
              alt={content.founderName}
            >
              {content.founderName.charAt(0)}
            </Avatar>
            <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 900, color: '#1e293b' }}>
                {content.founderTitle}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
                {content.founderBody}
              </Typography>
            </Stack>
          </Stack>

          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.5}
            sx={{ mt: 2.5 }}
            alignItems={{ md: 'stretch' }}
            useFlexGap
          >
            <TextField
              label={content.formEmailLabel}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              fullWidth
              size="small"
              required
              sx={{ bgcolor: 'common.white', borderRadius: 1 }}
            />
            <TextField
              label={content.formCompanyLabel}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              fullWidth
              size="small"
              sx={{ bgcolor: 'common.white', borderRadius: 1 }}
            />
            <TextField
              label={content.formIndustryLabel}
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              fullWidth
              size="small"
              sx={{ bgcolor: 'common.white', borderRadius: 1 }}
            />
            <Button type="submit" variant="contained" color="primary" sx={{ textTransform: 'none', fontWeight: 900, px: 2 }}>
              {content.formSubmitLabel}
            </Button>
          </Stack>
        </Box>
      </Container>
    </Box>
  );
}
