'use client';

import React from 'react';
import { Box, Stack, Tab, Tabs, Typography } from '@mui/material';
import type { HomepageV3SpacingVariant, HomepageV3Sx, IndustryTabContent } from './types';
import { stackGap } from './spacing';

export type IndustryTabSwitcherProps = {
  tabs: IndustryTabContent[];
  variant?: HomepageV3SpacingVariant;
  defaultTabId?: string;
  sx?: HomepageV3Sx;
};

export default function IndustryTabSwitcher({
  tabs,
  variant = 'standard',
  defaultTabId,
  sx,
}: IndustryTabSwitcherProps) {
  const initial = React.useMemo(() => {
    if (defaultTabId) {
      const ix = tabs.findIndex((t) => t.id === defaultTabId);
      if (ix >= 0) return ix;
    }
    return 0;
  }, [defaultTabId, tabs]);

  const [value, setValue] = React.useState(initial);
  React.useEffect(() => {
    setValue(initial);
  }, [initial]);

  const active = tabs[value] ?? tabs[0];
  const gap = stackGap(variant);

  if (!active) return null;

  return (
    <Stack spacing={gap} sx={sx}>
      <Tabs
        value={value}
        onChange={(_, v) => setValue(v)}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        sx={{
          minHeight: variant === 'dense' ? 40 : 48,
          '& .MuiTab-root': {
            textTransform: 'none',
            fontWeight: 700,
            minHeight: variant === 'dense' ? 40 : 48,
          },
        }}
      >
        {tabs.map((t, i) => (
          <Tab key={t.id} label={t.label} value={i} id={`industry-tab-${t.id}`} aria-controls={`industry-panel-${t.id}`} />
        ))}
      </Tabs>
      <Box
        role="tabpanel"
        id={`industry-panel-${active.id}`}
        aria-labelledby={`industry-tab-${active.id}`}
        sx={{ pt: 1 }}
      >
        <Stack spacing={1.5}>
          <Typography variant="overline" color="primary">
            {active.label}
          </Typography>
          <Typography variant="h5" fontWeight={800}>
            {active.headline}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.65 }}>
            {active.narrative}
          </Typography>
          <Box
            sx={(theme) => ({
              p: 2,
              borderRadius: 2,
              border: '1px solid',
              borderColor: theme.palette.divider,
              bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50',
            })}
          >
            <Typography variant="subtitle2" fontWeight={800} gutterBottom>
              Key capability
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {active.featureHighlight}
            </Typography>
          </Box>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                {active.statLabel}
              </Typography>
              <Typography variant="h6" fontWeight={800}>
                {active.statValue}
              </Typography>
            </Box>
          </Stack>
        </Stack>
      </Box>
    </Stack>
  );
}
