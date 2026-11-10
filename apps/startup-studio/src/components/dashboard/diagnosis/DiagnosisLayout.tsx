'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { ExplainerVisual, type ExplainerVisualProps } from '../visuals/ExplainerVisual';
import { StatBanner } from './StatBanner';

export function DiagnosisLayout({
  id,
  title,
  body,
  visual,
  banner,
  children,
}: {
  id: string;
  title: string;
  body?: string;
  visual?: ExplainerVisualProps;
  banner?: { id: string; tone: 'success' | 'warning' | 'error' | 'info'; title: string; body: string };
  children?: React.ReactNode;
}) {
  return (
    <Box id={id} component="section">
      <Typography variant="h5" fontWeight={700} gutterBottom>
        {title}
      </Typography>
      {body ? (
        <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
          {body}
        </Typography>
      ) : null}
      {banner ? <StatBanner {...banner} /> : null}
      {visual ? (
        <Box sx={{ mb: 3 }}>
          <ExplainerVisual {...visual} />
        </Box>
      ) : null}
      {children}
    </Box>
  );
}
