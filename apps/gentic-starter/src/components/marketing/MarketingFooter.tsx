'use client';

import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { starterIds, starterMarketingChrome } from '@/cms/starter';

type Props = {
  productName: string;
};

export function MarketingFooter({ productName }: Props) {
  return (
    <Box
      id={starterIds.marketing.footer}
      component="footer"
      sx={{
        borderTop: '1px solid',
        borderColor: 'divider',
        bgcolor: '#0f172a',
        color: 'rgba(248, 250, 252, 0.88)',
        py: { xs: 4, md: 5 },
      }}
    >
      <Container maxWidth="lg">
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
        >
          <Stack spacing={0.5}>
            <Typography fontWeight={700}>{productName}</Typography>
            <Typography variant="body2" sx={{ color: 'rgba(148, 163, 184, 0.95)' }}>
              {starterMarketingChrome.footerTagline}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={2.5} flexWrap="wrap" useFlexGap>
            {starterMarketingChrome.footerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                underline="hover"
                target={link.external ? '_blank' : undefined}
                rel={link.external ? 'noreferrer' : undefined}
                sx={{ color: 'rgba(226, 232, 240, 0.95)', fontWeight: 560 }}
              >
                {link.label}
              </Link>
            ))}
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
