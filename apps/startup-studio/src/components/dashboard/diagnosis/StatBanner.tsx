'use client';

import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';

type Tone = 'success' | 'warning' | 'error' | 'info';

export function StatBanner({
  id,
  tone,
  title,
  body,
}: {
  id: string;
  tone: Tone;
  title: string;
  body: string;
}) {
  return (
    <Alert id={id} severity={tone} sx={{ mb: 2 }}>
      <AlertTitle>{title}</AlertTitle>
      {body}
    </Alert>
  );
}
