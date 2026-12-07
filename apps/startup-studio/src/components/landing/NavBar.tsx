'use client';

import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { launchOsAppMeta, launchOsIds } from '@/cms/launchos';
import type { LandingCopy } from '@/cms/launchos-landing';
import { techFounderLandingCopy } from '@/cms/launchos-landing';
import { trackEvent } from '@/lib/analytics/client';
import { launchOsColors } from '@/theme';

type NavBarProps = {
  onCtaClick: () => void;
  copy?: LandingCopy;
};

function scrollToHash(href: string, eventName: string) {
  trackEvent('cta_click', eventName);
  const id = href.replace(/^#/, '');
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.history.replaceState(null, '', href);
}

export function NavBar({ onCtaClick, copy = techFounderLandingCopy }: NavBarProps) {
  return (
    <AppBar
      id={launchOsIds.nav.root}
      position="static"
      square
      elevation={0}
      sx={{
        borderRadius: 0,
        bgcolor: 'rgba(2, 6, 23, 0.92)',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ minHeight: { xs: 64, md: 72 }, gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexGrow: 1, minWidth: 0 }}>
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
                whiteSpace: 'nowrap',
              }}
            >
              {copy.brandBadge}
            </Box>
          </Box>

          <Link
            id={launchOsIds.nav.methodology}
            href={copy.nav.secondaryHref}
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
              event.preventDefault();
              scrollToHash(copy.nav.secondaryHref, 'nav_methodology');
            }}
          >
            {copy.nav.secondaryLabel}
          </Link>

          <Link
            id={launchOsIds.nav.faq}
            href={copy.nav.faqHref}
            underline="none"
            color="text.secondary"
            sx={{
              display: { xs: 'none', md: 'inline' },
              fontSize: '0.92rem',
              fontWeight: 500,
              mr: 1,
              transition: 'color 180ms ease',
              '&:hover': { color: 'text.primary' },
            }}
            onClick={(event) => {
              event.preventDefault();
              scrollToHash(copy.nav.faqHref, 'nav_faq');
            }}
          >
            {copy.nav.faqLabel}
          </Link>

          <Button
            id={launchOsIds.nav.cta}
            variant="contained"
            onClick={() => {
              trackEvent('cta_click', 'nav_priority_access', { utm_icp: copy.icp });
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
            {copy.nav.ctaLabel}
          </Button>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
