'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { RadarChart } from '@mui/x-charts/RadarChart';

type Axis = { id: string; label: string };

type Props = {
  id: string;
  ariaLabel: string;
  caption?: string;
  axes?: Axis[];
  values?: number[];
};

const DEFAULT_AXES: Axis[] = [
  { id: 'tech', label: 'Tech' },
  { id: 'domain', label: 'Domain' },
  { id: 'gtm', label: 'GTM' },
  { id: 'trend', label: 'Trend' },
  { id: 'mission', label: 'Mission' },
];

export function ExplainerRadar({
  id,
  ariaLabel,
  caption,
  axes = DEFAULT_AXES,
  values,
}: Props) {
  const data = axes.map((_, i) => {
    const raw = values?.[i];
    if (raw == null) return 0.35;
    return Math.min(1, Math.max(0, raw));
  });

  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%', maxWidth: 420 }}>
      <RadarChart
        height={280}
        hideLegend
        series={[
          {
            id: 'archetype',
            label: 'Archetype mix',
            data,
            fillArea: true,
            color: '#6366f1',
          },
        ]}
        radar={{
          metrics: axes.map((axis) => ({ name: axis.label, max: 1 })),
          max: 1,
        }}
        margin={{ top: 24, bottom: 24, left: 40, right: 40 }}
      />
      {caption ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}
