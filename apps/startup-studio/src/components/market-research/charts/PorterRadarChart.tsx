'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { RadarChart } from '@mui/x-charts/RadarChart';

const FORCE_LABELS: Record<string, string> = {
  competitive_rivalry: 'Rivalry',
  buyer_power: 'Buyer power',
  supplier_power: 'Supplier power',
  threat_of_substitutes: 'Substitutes',
  threat_of_new_entrants: 'New entrants',
};

type ForceRow = {
  force: string;
  score1to5: number;
};

type Props = {
  id: string;
  ariaLabel: string;
  forces: ForceRow[];
  caption?: string;
};

export function PorterRadarChart({ id, ariaLabel, forces, caption }: Props) {
  if (!forces.length) {
    return (
      <Box id={id} role="img" aria-label={ariaLabel}>
        <Typography variant="body2" color="text.secondary">
          Porter scores not yet available.
        </Typography>
      </Box>
    );
  }

  const metrics = forces.map((f) => ({
    name: FORCE_LABELS[f.force] || f.force,
    max: 5,
  }));
  const data = forces.map((f) => f.score1to5);

  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%', maxWidth: 420 }}>
      <RadarChart
        height={280}
        hideLegend
        series={[
          {
            id: 'porter',
            label: "Porter's Five Forces",
            data,
            fillArea: true,
            color: '#0f766e',
          },
        ]}
        radar={{ metrics, max: 5 }}
        margin={{ top: 24, bottom: 24, left: 40, right: 40 }}
      />
      {caption ? (
        <Typography variant="caption" color="text.secondary">
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}
