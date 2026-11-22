'use client';

import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { starterIds, starterMarketingChrome } from '@/cms/starter';
import { MARKETING_HERO_GRADIENT } from './marketing-gradient';

type Props = {
  productName: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
};

export function MarketingAppBar({ productName, primaryCtaLabel, primaryCtaHref }: Props) {
  return (
    <AppBar
      id={starterIds.marketing.appBar}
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
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ minHeight: 64, gap: 2 }}>
          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
            <Box
              aria-hidden
              sx={{
                width: 28,
                height: 28,
                borderRadius: 1.5,
                background: 'linear-gradient(135deg, #a5f3fc 0%, #93c5fd 55%, #c4b5fd 100%)',
              }}
            />
            <Typography
              variant="subtitle1"
              fontWeight={700}
              noWrap
              sx={{ letterSpacing: '-0.02em', color: '#0f172a' }}
            >
              {productName}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <Button
              id={starterIds.marketing.login}
              href={starterMarketingChrome.loginHref}
              variant="text"
              sx={{ color: '#334155' }}
            >
              {starterMarketingChrome.loginLabel}
            </Button>
            <Button
              id={starterIds.marketing.cta}
              href={primaryCtaHref}
              variant="contained"
              size="medium"
              color="primary"
            >
              {primaryCtaLabel}
            </Button>
          </Stack>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
