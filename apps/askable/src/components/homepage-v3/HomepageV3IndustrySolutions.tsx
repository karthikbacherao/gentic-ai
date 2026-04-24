'use client';

import React from 'react';
import NextLink from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Box, Chip, Container, Link as MuiLink, Stack, Tab, Tabs, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Building2, Landmark, Plane, ShoppingBag } from 'lucide-react';

type IndustrySolutionsCms = typeof import('@/cms/askable-homepage-v3').askableHomepageV3IndustrySolutions;

export type HomepageV3IndustrySolutionsProps = {
  content: IndustrySolutionsCms;
};

function IndustryIcon({ id }: { id: string }) {
  const common = { size: 56, strokeWidth: 1.5, color: 'currentColor' as const };
  switch (id) {
    case 'bfsi':
      return <Landmark {...common} aria-hidden />;
    case 'ecommerce':
      return <ShoppingBag {...common} aria-hidden />;
    case 'travel':
      return <Plane {...common} aria-hidden />;
    case 'realestate':
      return <Building2 {...common} aria-hidden />;
    default:
      return null;
  }
}

export default function HomepageV3IndustrySolutions({ content }: HomepageV3IndustrySolutionsProps) {
  const [tabIndex, setTabIndex] = React.useState(0);
  const active = content.tabs[tabIndex] ?? content.tabs[0];

  return (
    <Box
      component="section"
      sx={(theme) => ({
        py: { xs: 5, md: 8 },
        bgcolor: 'background.default',
        borderTop: `1px solid ${alpha(theme.palette.divider, 0.85)}`,
      })}
    >
      <Container maxWidth="lg">
        <Stack spacing={1} sx={{ mb: { xs: 2.5, md: 3 }, maxWidth: 720 }}>
          <Typography variant="h2" sx={{ fontWeight: 800, letterSpacing: '-0.02em', fontSize: { xs: '1.65rem', sm: '2rem' } }}>
            {content.title}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.65 }}>
            {content.subtitle}
          </Typography>
        </Stack>

        <Tabs
          value={tabIndex}
          onChange={(_, v) => setTabIndex(v as number)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          TabIndicatorProps={{
            sx: {
              height: 3,
              borderRadius: 999,
              bgcolor: 'primary.main',
            },
          }}
          sx={{
            minHeight: 48,
            borderBottom: 1,
            borderColor: 'divider',
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 800,
              minHeight: 48,
              fontSize: '0.95rem',
            },
          }}
        >
          {content.tabs.map((tab, i) => (
            <Tab key={tab.id} label={tab.label} value={i} id={`industry-tab-${tab.id}`} aria-controls={`industry-panel-${tab.id}`} />
          ))}
        </Tabs>

        <Box sx={{ pt: { xs: 3, md: 4 }, minHeight: { xs: 280, md: 240 } }}>
          <AnimatePresence mode="wait" initial={false}>
            {active && (
              <motion.div
                key={active.id}
                role="tabpanel"
                id={`industry-panel-${active.id}`}
                aria-labelledby={`industry-tab-${active.id}`}
                initial={{ opacity: 0, x: 28 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -22 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems="stretch">
                  <Stack spacing={2.5} sx={{ flex: { md: '1 1 50%' }, minWidth: 0 }}>
                    <Typography variant="overline" color="primary" sx={{ fontWeight: 800 }}>
                      {active.tailoredLine}
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.65 }}>
                      {active.body}
                    </Typography>
                    <Stack spacing={1}>
                      {active.features.map((f) => (
                        <Typography key={f} variant="subtitle2" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box
                            component="span"
                            sx={(theme) => ({
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              bgcolor: theme.palette.primary.main,
                            })}
                          />
                          {f}
                        </Typography>
                      ))}
                    </Stack>
                  </Stack>

                  <Stack
                    spacing={2}
                    alignItems={{ xs: 'flex-start', md: 'center' }}
                    justifyContent="center"
                    sx={{
                      flex: { md: '1 1 50%' },
                      minWidth: 0,
                      p: { xs: 0, md: 2 },
                      borderRadius: 3,
                      bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.08 : 0.06),
                      border: (theme) => `1px solid ${alpha(theme.palette.primary.main, 0.2)}`,
                    }}
                  >
                    <Box sx={{ color: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <IndustryIcon id={active.id} />
                    </Box>
                    <Chip
                      label={active.roiBadge}
                      color="primary"
                      sx={{ fontWeight: 800, py: 2.5, px: 0.5, fontSize: '0.85rem', height: 'auto', lineHeight: 1.35 }}
                    />
                  </Stack>
                </Stack>

                <MuiLink
                  component={NextLink}
                  href={active.caseStudyHref}
                  underline="hover"
                  sx={{ mt: 3, display: 'inline-flex', fontWeight: 800, alignItems: 'center', gap: 0.5 }}
                >
                  Explore {active.label} case study →
                </MuiLink>
              </motion.div>
            )}
          </AnimatePresence>
        </Box>
      </Container>
    </Box>
  );
}
