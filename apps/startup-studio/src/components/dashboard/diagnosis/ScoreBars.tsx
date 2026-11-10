'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export type ScoreBarItem = {
  id: string;
  label: string;
  value: number;
  max?: number;
  band?: 'superpower' | 'core' | 'gap' | string;
};

const BAND_COLOR: Record<string, string> = {
  superpower: '#6366f1',
  core: '#8b5cf6',
  gap: '#b45309',
};

export function ScoreBars({
  id,
  title,
  items,
}: {
  id: string;
  title?: string;
  items: ScoreBarItem[];
}) {
  return (
    <Box id={id} sx={{ mb: 2 }}>
      {title ? (
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          {title}
        </Typography>
      ) : null}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        {items.map((item) => {
          const max = item.max ?? 10;
          const pct = Math.min(100, Math.max(0, (item.value / max) * 100));
          const color = BAND_COLOR[item.band || ''] || '#64748b';
          return (
            <Box key={item.id} id={item.id}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                <Typography variant="body2" fontWeight={600}>
                  {item.label}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {item.value.toFixed(1)} / {max}
                  {item.band ? ` · ${item.band}` : ''}
                </Typography>
              </Box>
              <Box
                sx={{
                  height: 10,
                  borderRadius: 999,
                  bgcolor: 'grey.200',
                  overflow: 'hidden',
                }}
              >
                <Box sx={{ width: `${pct}%`, height: '100%', bgcolor: color }} />
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
