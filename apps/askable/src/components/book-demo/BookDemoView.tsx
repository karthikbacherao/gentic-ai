'use client';

import * as React from 'react';
import {
  Avatar,
  Box,
  Button,
  Container,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import Link from 'next/link';
import {
  askableBookDemoCms,
} from '@/cms/askable-book-demo';
import { trackBookDemoClick, trackBookDemoPageView } from '@/lib/utils/analytics';
import CalendlyEmbed from './CalendlyEmbed';

type BookDemoViewProps = {
  /** Resolved on the server so Cloud Run runtime env works. */
  calendlyUrl?: string;
};

export default function BookDemoView({ calendlyUrl = '' }: BookDemoViewProps) {
  const hasCalendly = Boolean(calendlyUrl.trim());

  React.useEffect(() => {
    trackBookDemoPageView();
  }, []);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        py: { xs: 4, md: 6 },
      }}
    >
      <Container maxWidth="md">
        <Stack spacing={3} alignItems="center">
          <Button
            component={Link}
            href="/"
            sx={{ alignSelf: 'flex-start', color: 'white', textTransform: 'none' }}
          >
            ← Back to Askable
          </Button>

          <Stack direction="row" spacing={1.5} alignItems="center">
            <Avatar
              sx={{
                width: 48,
                height: 48,
                fontWeight: 800,
                bgcolor: '#fff',
                color: '#4f46e5',
              }}
            >
              {askableBookDemoCms.founder.initials}
            </Avatar>
            <Box>
              <Typography sx={{ color: 'white', fontWeight: 800, fontSize: { xs: 22, md: 28 } }}>
                {askableBookDemoCms.headline}
              </Typography>
              <Typography sx={{ color: alpha('#fff', 0.9), fontSize: 14 }}>
                {askableBookDemoCms.founder.name} · {askableBookDemoCms.founder.role}
              </Typography>
            </Box>
          </Stack>

          <Typography
            sx={{
              color: alpha('#fff', 0.92),
              textAlign: 'center',
              maxWidth: 640,
              fontSize: { xs: 15, md: 17 },
            }}
          >
            {askableBookDemoCms.subheadline}
          </Typography>

          <Box
            sx={{
              width: '100%',
              borderRadius: 3,
              bgcolor: alpha('#fff', 0.98),
              p: { xs: 1.5, md: 2 },
              boxShadow: '0 16px 48px rgba(0,0,0,0.18)',
            }}
          >
            {hasCalendly ? (
              <CalendlyEmbed
                url={calendlyUrl}
                minHeightPx={askableBookDemoCms.embedMinHeightPx}
              />
            ) : (
              <Stack spacing={2} alignItems="center" sx={{ py: 6, px: 2 }}>
                <Typography sx={{ fontWeight: 700, textAlign: 'center' }}>
                  Scheduler is almost ready
                </Typography>
                <Typography sx={{ color: 'text.secondary', textAlign: 'center', maxWidth: 420 }}>
                  Set <code>NEXT_PUBLIC_CALENDLY_BOOKING_URL</code> to your Calendly event link to
                  embed booking on this page. Until then, use the calendar link below.
                </Typography>
                <Button
                  variant="contained"
                  href={askableBookDemoCms.fallbackBookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackBookDemoClick('book_demo_page')}
                  sx={{ textTransform: 'none', fontWeight: 700 }}
                >
                  {askableBookDemoCms.fallbackCtaLabel}
                </Button>
              </Stack>
            )}
          </Box>

          {hasCalendly ? (
            <Button
              href={askableBookDemoCms.fallbackBookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ color: alpha('#fff', 0.9), textTransform: 'none' }}
            >
              {askableBookDemoCms.fallbackCtaLabel}
            </Button>
          ) : null}

          <Typography sx={{ color: alpha('#fff', 0.8), fontSize: 13, textAlign: 'center' }}>
            {askableBookDemoCms.supportNote}
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}
