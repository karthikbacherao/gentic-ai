'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { BarChart } from '@mui/x-charts/BarChart';
import type { InterviewRecord } from '@/lib/problem-validation/artifacts/board-schema';
import { EXPERIMENT_IDS } from '@/lib/problem-validation/artifacts/keys';

type Props = {
  id: string;
  ariaLabel: string;
  interviews: InterviewRecord[];
  caption?: string;
};

export function BeachheadPainChart({ id, ariaLabel, interviews, caption }: Props) {
  const passed = interviews.filter((i) => i.momTestPass);
  if (!passed.length) {
    return (
      <Box id={id} role="img" aria-label={ariaLabel}>
        <Typography variant="body2" color="text.secondary">
          Beachhead pain comparison appears after Mom Test–passed interviews.
        </Typography>
      </Box>
    );
  }

  const labels = [...EXPERIMENT_IDS];
  const strongPct = labels.map((expId) => {
    const rows = passed.filter((i) => i.experimentId === expId);
    if (!rows.length) return 0;
    const strong = rows.filter((i) => i.evidence?.icpFit === 'strong').length;
    return Math.round((strong / rows.length) * 1000) / 10;
  });
  const counts = labels.map(
    (expId) => passed.filter((i) => i.experimentId === expId).length,
  );

  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%', mb: 2 }}>
      <Typography variant="subtitle2" fontWeight={700} gutterBottom>
        Strong ICP pain by experiment
      </Typography>
      <BarChart
        height={220}
        hideLegend
        margin={{ left: 8, right: 8, top: 16, bottom: 8 }}
        xAxis={[{ data: labels, scaleType: 'band' }]}
        yAxis={[{ min: 0, max: 100, label: 'Strong %' }]}
        series={[{ id: 'strong', data: strongPct, label: 'Strong pain %', color: '#0f766e' }]}
        grid={{ horizontal: true }}
      />
      <Typography variant="caption" color="text.secondary" display="block">
        {caption ||
          `Passed n by experiment: ${labels.map((l, i) => `${l}=${counts[i]}`).join(' · ')}`}
      </Typography>
    </Box>
  );
}
