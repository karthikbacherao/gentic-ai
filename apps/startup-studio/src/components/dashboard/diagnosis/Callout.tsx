'use client';

import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';

export function Callout({
  id,
  tone,
  title,
  body,
  role = undefined,
}: {
  id: string;
  tone: 'success' | 'warning' | 'error' | 'info';
  title: string;
  body: string;
  role?: 'alert';
}) {
  return (
    <Alert id={id} severity={tone} role={role} sx={{ mb: 2 }}>
      <AlertTitle>{title}</AlertTitle>
      {body}
    </Alert>
  );
}
