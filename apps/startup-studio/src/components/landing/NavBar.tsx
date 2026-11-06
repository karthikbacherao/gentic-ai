'use client';

import * as React from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { launchOsAppMeta, launchOsIds, launchOsNav } from '@/cms/launchos';
import { launchOsColors } from '@/theme';
import { trackEvent } from '@/lib/analytics/client';

type NavBarProps = {
  onCtaClick: () => void;
};

export function NavBar({ onCtaClick }: NavBarProps) {
  return (
    <AppBar
      id={launchOsIds.nav.root}
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: 'rgba(2, 6, 23, 0.72)',
        backdropFilter: 'blur(14px)',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ minHeight: { xs: 64, md: 72 }, gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexGrow: 1 }}>
            <Typography
              component="span"
              sx={{
                fontFamily: 'var(--font-sora), Sora, sans-serif',
                fontWeight: 650,
                fontSize: { xs: '1rem', md: '1.1rem' },
                letterSpacing: '-0.03em',
                color: 'common.white',
              }}
            >
              {launchOsAppMeta.brandWordmark}
            </Typography>
            <Box
              component="span"
              sx={{
                px: 1.25,
                py: 0.35,
                borderRadius: 999,
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.02em',
                color: '#041016',
                background: launchOsColors.gradient,
                boxShadow: `0 0 20px ${launchOsColors.glow}`,
              }}
            >
              {launchOsAppMeta.badgeLabel}
            </Box>
          </Box>

          <Link
            id={launchOsIds.nav.methodology}
            href={launchOsNav.methodologyHref}
            underline="none"
            color="text.secondary"
            sx={{
              display: { xs: 'none', sm: 'inline' },
              fontSize: '0.92rem',
              fontWeight: 500,
              mr: 1,
              transition: 'color 180ms ease',
              '&:hover': { color: 'text.primary' },
            }}
            onClick={(event) => {
              trackEvent('cta_click', 'nav_methodology');
              const target = document.getElementById(launchOsIds.methodology.section);
              if (!target) return;
              event.preventDefault();
              target.scrollIntoView({ behavior: 'smooth', block: 'start' });
              window.history.replaceState(null, '', launchOsNav.methodologyHref);
            }}
          >
            {launchOsNav.methodologyLabel}
          </Link>

          <Button
            id={launchOsIds.nav.cta}
            variant="contained"
            onClick={() => {
              trackEvent('cta_click', 'nav_priority_access');
              onCtaClick();
            }}
            sx={{
              background: launchOsColors.gradient,
              boxShadow: `0 0 24px ${launchOsColors.glow}`,
              '&:hover': {
                background: launchOsColors.gradient,
                filter: 'brightness(1.08)',
                boxShadow: `0 0 32px ${launchOsColors.glow}`,
              },
            }}
          >
            {launchOsNav.ctaLabel}
          </Button>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
