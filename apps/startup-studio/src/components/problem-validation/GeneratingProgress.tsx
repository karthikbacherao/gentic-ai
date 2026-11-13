'use client';

import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';

type Props = {
  id?: string;
  active: boolean;
  label?: string;
};

export function GeneratingProgress({
  id = 'launchos-pv-generating',
  active,
  label = 'Generating content…',
}: Props) {
  if (!active) return null;
  return (
    <Box id={id} sx={{ mb: 2 }} aria-live="polite" aria-busy="true">
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
        {label}
      </Typography>
      <LinearProgress />
    </Box>
  );
}
