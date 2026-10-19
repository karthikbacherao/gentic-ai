'use client';

import React from 'react';
import NextLink from 'next/link';
import { Box, Container, Link as MuiLink, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';

type FooterColumn = (typeof import('@/cms/askable-homepage-v3').askableHomepageV3MegaMenu)[number];
type FooterLinks = typeof import('@/cms/askable-homepage-v3').askableHomepageV3Footer;

export type HomepageV3FooterProps = {
  columns: readonly FooterColumn[];
  brandLabel: string;
  brandSubscript?: string;
  links: FooterLinks;
  /** Optional agent/SSR subscript content rendered inside the dark footer. */
  children?: React.ReactNode;
};

export default function HomepageV3Footer({
  columns,
  brandLabel,
  brandSubscript,
  links,
  children,
}: HomepageV3FooterProps) {
  return (
    <Box
      component="footer"
      sx={(theme) => ({
        py: { xs: 4, md: 6 },
        mt: 0,
        bgcolor: theme.palette.mode === 'dark' ? '#0a0a0a' : '#212121',
        color: alpha('#fff', 0.9),
        borderTop: `1px solid ${alpha(theme.palette.divider, 0.3)}`,
      })}
    >
      <Container maxWidth="lg">
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={4} justifyContent="space-between">
          <Stack spacing={1.25} sx={{ maxWidth: 360 }}>
            <Stack spacing={0.1} sx={{ width: 'fit-content' }}>
              <Typography variant="h6" sx={{ fontWeight: 800, color: 'common.white' }}>
                {brandLabel}
              </Typography>
              {brandSubscript ? (
                <Typography
                  variant="caption"
                  sx={{ color: alpha('#fff', 0.78), fontWeight: 700, mt: -0.5, textAlign: 'right' }}
                >
                  {brandSubscript}
                </Typography>
              ) : null}
            </Stack>
            <Typography variant="body2" sx={{ color: alpha('#fff', 0.72), lineHeight: 1.6 }}>
              Voice AI agents for support, booking, and sales. Built for scale with transparent pricing from 1¢ per minute.
            </Typography>
            <Typography variant="caption" sx={{ color: alpha('#fff', 0.66), lineHeight: 1.5 }}>
              We take security seriously. Contact us for our latest security audits and data processing agreements.
            </Typography>
          </Stack>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={{ xs: 2, sm: 4, md: 6 }}
            sx={{ flexWrap: 'wrap' }}
          >
            {columns.map((column) => (
              <Stack key={column.id} spacing={1} sx={{ minWidth: 150 }}>
                <Typography
                  variant="overline"
                  sx={{ color: alpha('#fff', 0.62), fontWeight: 800, letterSpacing: 0.08 }}
                >
                  {column.label}
                </Typography>
                {column.items.map((item) => (
                  <MuiLink
                    key={`${column.id}-${item.label}-${item.href}`}
                    component={NextLink}
                    href={item.href}
                    underline="hover"
                    sx={{ color: alpha('#fff', 0.88), fontWeight: 600, fontSize: '0.9rem' }}
                  >
                    {item.label}
                  </MuiLink>
                ))}
              </Stack>
            ))}
          </Stack>
        </Stack>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          sx={{ mt: 4, pt: 2, borderTop: `1px solid ${alpha('#fff', 0.14)}` }}
        >
          <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
            {links.resourceLinks.map((item) => (
              <MuiLink
                key={item.label}
                component={NextLink}
                href={item.href}
                underline="hover"
                sx={{ color: alpha('#fff', 0.72), fontWeight: 600, fontSize: '0.85rem' }}
              >
                {item.label}
              </MuiLink>
            ))}
          </Stack>
          <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
            {links.socialLinks.map((item) => (
              <MuiLink
                key={item.label}
                component={NextLink}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                underline="hover"
                sx={{ color: alpha('#fff', 0.8), fontWeight: 700, fontSize: '0.85rem' }}
              >
                {item.label}
              </MuiLink>
            ))}
          </Stack>
        </Stack>

        <Typography variant="caption" sx={{ display: 'block', mt: 2, color: alpha('#fff', 0.55) }}>
          {`© ${new Date().getFullYear()} ${brandSubscript ? `${brandLabel} ${brandSubscript}` : brandLabel}. All rights reserved.`}
        </Typography>
        <Typography variant="caption" sx={{ display: 'block', mt: 0.7, color: alpha('#fff', 0.5) }}>
          Last updated: {new Date(links.lastUpdated).toLocaleString()}
        </Typography>

        {children ? (
          <Box
            sx={{
              mt: 2.5,
              pt: 2,
              borderTop: `1px solid ${alpha('#fff', 0.1)}`,
            }}
          >
            {children}
          </Box>
        ) : null}
      </Container>
    </Box>
  );
}
