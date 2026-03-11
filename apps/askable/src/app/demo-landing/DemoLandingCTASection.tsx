'use client';

import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Stack,
  useTheme,
  useMediaQuery,
  Grid,
  Button,
} from '@mui/material';
import Script from 'next/script';
import DemoSignupForm from './DemoSignupForm';

type CTAContent = {
  headline: string;
  subheadline: string;
  formTitle: string;
  formSubtext: string;
  benefits: string[];
};

const defaultContent: CTAContent = {
  headline: 'See Askable in Action',
  subheadline:
    'Get a personalized demo and see how voice AI can transform your customer experience and lead conversion.',
  formTitle: 'Request a Demo',
  formSubtext: "We'll reach out within one business day to schedule your demo.",
  benefits: ['Free setup consultation', 'Custom use-case walkthrough', 'No commitment required'],
};

export default function DemoLandingCTASection({ content }: { content?: Partial<CTAContent> }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const cta = { ...defaultContent, ...content };
  const [apiBaseUrl, setApiBaseUrl] = useState(
    process.env.NODE_ENV === 'development'
      ? 'http://localhost:3000'
      : 'https://askable.gentic.in'
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setApiBaseUrl(window.location.origin);
    }
  }, []);

  return (
    <Box
      id="request-demo"
      sx={{
        py: { xs: 8, md: 12 },
        background: 'linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)',
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: `
            radial-gradient(circle at 70% 30%, rgba(102, 126, 234, 0.2) 0%, transparent 50%),
            radial-gradient(circle at 30% 70%, rgba(118, 75, 162, 0.2) 0%, transparent 50%)
          `,
          pointerEvents: 'none',
        },
      }}
    >
      {/* Embeddable Voice Widget (AS-WIDGET-2-6) + Voice Form (AS-WIDGET-2-8): embed in left column, attaches to CTA form so agent can fill it by voice. Use stable URL so script loads once (avoid Date.now() which caused re-renders to load script twice and double responses). */}
      <Script
        src="/versions/dev/askable-ws.js"
        data-site-id="askable-phone-agent"
        data-widget-type="ws"
        data-api-base-url={apiBaseUrl}
        data-embed-container="#askable-embed-container"
        data-embed="true"
        data-form-id="demo-cta-form"
        data-language="en"
        data-auto-open="false"
        data-auto-start="false"
        data-theme="dark"
        data-size="medium"
        data-label="Try the voice agent"
        strategy="afterInteractive"
      />
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
        <Stack spacing={5} alignItems="center" textAlign="center">
          <Stack spacing={2}>
            <Typography
              variant={isMobile ? 'h4' : 'h3'}
              sx={{
                fontWeight: 700,
                color: 'white',
                lineHeight: 1.2,
              }}
            >
              {cta.headline}
            </Typography>
            <Typography
              variant="h6"
              sx={{
                color: 'rgba(255,255,255,0.8)',
                fontWeight: 400,
                maxWidth: 560,
                mx: 'auto',
                lineHeight: 1.5,
              }}
            >
              {cta.subheadline}
            </Typography>
          </Stack>

          <Grid container spacing={4} justifyContent="center" alignItems="stretch">
            <Grid size={{ xs: 12, md: 5 }}>
              <Box
                id="askable-embed-container"
                sx={{
                  height: '100%',
                  width: '100%',
                  minWidth: { xs: '100%', sm: 280, md: 320 },
                  p: 4,
                  borderRadius: 3,
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 220,
                }}
              >
                <Stack spacing={2} alignItems="center" sx={{ width: '100%', my: 2 }}>
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 600, color: 'white', textAlign: 'center' }}
                  >
                    Talk to the voice demo
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      color: 'rgba(255,255,255,0.75)',
                      textAlign: 'center',
                      maxWidth: 260,
                    }}
                  >
                    Use voice to fill out the form.
                  </Typography>
                </Stack>
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 5 }}>
              <Box
                sx={{
                  width: '100%',
                  maxWidth: 440,
                  minWidth: { xs: '100%', sm: 300, md: 360 },
                  mx: 'auto',
                  p: 4,
                  borderRadius: 3,
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
                }}
              >
                <Stack spacing={3} alignItems="stretch">
                  <Typography variant="h5" sx={{ fontWeight: 600, color: 'white' }}>
                    {cta.formTitle}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                    {cta.formSubtext}
                  </Typography>
                  <DemoSignupForm />
                </Stack>
              </Box>
            </Grid>
          </Grid>

          <Stack direction="row" flexWrap="wrap" justifyContent="center" gap={2}>
            {cta.benefits.map((b, i) => (
              <Typography key={i} variant="body2" sx={{ color: 'rgba(255,255,255,0.65)' }}>
                ✓ {b}
              </Typography>
            ))}
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
