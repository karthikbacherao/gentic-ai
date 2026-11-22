'use client';

import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';

/** Shared pastel hero/app-bar wash — bright cyan → sky → soft lilac. */
export const MARKETING_HERO_GRADIENT =
  'linear-gradient(135deg, #ecfeff 0%, #e0f2fe 34%, #dbeafe 62%, #ede9fe 100%)';

type AppBarProps = {
  productName: string;
  primaryCtaLabel: string;
  onPrimaryCta: () => void;
};

export function LandingAppBar({ productName, primaryCtaLabel, onPrimaryCta }: AppBarProps) {
  return (
    <AppBar
      position="static"
      square
      elevation={0}
      color="transparent"
      sx={{
        borderRadius: 0,
        borderBottom: '1px solid',
        borderColor: 'rgba(148, 163, 184, 0.35)',
        background: MARKETING_HERO_GRADIENT,
        color: '#0f172a',
      }}
    >
      <Container maxWidth="md">
        <Toolbar disableGutters sx={{ minHeight: 60, gap: 2 }}>
          <Typography
            variant="subtitle1"
            fontWeight={750}
            sx={{ flex: 1, letterSpacing: '-0.02em', color: '#0f172a' }}
          >
            {productName}
          </Typography>
          <Button variant="contained" color="primary" onClick={onPrimaryCta}>
            {primaryCtaLabel}
          </Button>
        </Toolbar>
      </Container>
    </AppBar>
  );
}

type FooterProps = {
  productName: string;
};

export function LandingFooter({ productName }: FooterProps) {
  return (
    <Box
      component="footer"
      sx={{
        borderTop: '1px solid',
        borderColor: 'divider',
        bgcolor: '#0f172a',
        color: 'rgba(248, 250, 252, 0.9)',
        py: 4,
      }}
    >
      <Container maxWidth="md">
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
        >
          <Typography fontWeight={700}>{productName}</Typography>
          <Link
            href="https://gentic.in"
            target="_blank"
            rel="noreferrer"
            underline="hover"
            sx={{ color: 'rgba(226, 232, 240, 0.95)', fontWeight: 560 }}
          >
            Build with Gentic AI
          </Link>
        </Stack>
      </Container>
    </Box>
  );
}
