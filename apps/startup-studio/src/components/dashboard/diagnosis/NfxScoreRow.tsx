'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { BarChart } from '@mui/x-charts/BarChart';

export type NfxScoreItem = {
  id: string;
  label: string;
  value: number;
};

export function NfxScoreRow({
  id,
  title,
  items,
  compositeLabel,
  compositeValue,
}: {
  id: string;
  title?: string;
  items: NfxScoreItem[];
  compositeLabel?: string;
  compositeValue?: string;
}) {
  return (
    <Box id={id} sx={{ mb: 2 }}>
      {title ? (
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          {title}
        </Typography>
      ) : null}
      <BarChart
        height={220}
        hideLegend
        margin={{ left: 8, right: 16, top: 16, bottom: 8 }}
        xAxis={[{ data: items.map((item) => item.label), scaleType: 'band' }]}
        yAxis={[{ min: 0, max: 5, label: 'Score' }]}
        series={[
          {
            id: 'nfx',
            data: items.map((item) => item.value),
            label: 'NFX vector',
            color: '#6366f1',
          },
        ]}
        grid={{ horizontal: true }}
      />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 0.5 }}>
        {items.map((item) => (
          <Typography key={item.id} id={item.id} variant="caption" color="text.secondary">
            {item.label}: <strong>{item.value}</strong>
          </Typography>
        ))}
      </Box>
      {compositeLabel ? (
        <Typography variant="body2" sx={{ mt: 1.5 }} fontWeight={600}>
          {compositeLabel}: {compositeValue}
        </Typography>
      ) : null}
    </Box>
  );
}
