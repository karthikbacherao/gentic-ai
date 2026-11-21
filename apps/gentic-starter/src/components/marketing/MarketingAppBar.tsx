'use client';

import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { starterIds, starterMarketingChrome } from '@/cms/starter';

type Props = {
  productName: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
};

export function MarketingAppBar({ productName, primaryCtaLabel, primaryCtaHref }: Props) {
  return (
    <AppBar
      id={starterIds.marketing.appBar}
      position="sticky"
      elevation={0}
      color="transparent"
      sx={{
        borderBottom: '1px solid',
        borderColor: 'divider',
        bgcolor: 'rgba(250, 250, 250, 0.86)',
        backdropFilter: 'blur(10px)',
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
                background: 'linear-gradient(135deg, #0f172a 0%, #0ea5e9 100%)',
              }}
            />
            <Typography
              variant="subtitle1"
              fontWeight={700}
              noWrap
              sx={{ letterSpacing: '-0.02em' }}
            >
              {productName}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <Button
              id={starterIds.marketing.login}
              href={starterMarketingChrome.loginHref}
              variant="text"
              color="inherit"
            >
              {starterMarketingChrome.loginLabel}
            </Button>
            <Button
              id={starterIds.marketing.cta}
              href={primaryCtaHref}
              variant="contained"
              size="medium"
            >
              {primaryCtaLabel}
            </Button>
          </Stack>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
