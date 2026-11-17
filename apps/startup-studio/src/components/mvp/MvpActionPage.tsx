'use client';

import type { ReactNode } from 'react';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

type Props = {
  title: string;
  description: string;
  callToAction?: string;
  children: ReactNode;
};

/** One-action page shell: clear goal, CTA hint, then the interactive surface. */
export function MvpActionPage({ title, description, callToAction, children }: Props) {
  return (
    <Stack spacing={2.5}>
      <Stack spacing={1}>
        <Typography variant="h5" fontWeight={800}>
          {title}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {description}
        </Typography>
        {callToAction ? (
          <Typography variant="subtitle2" fontWeight={700} color="primary.main">
            {callToAction}
          </Typography>
        ) : null}
      </Stack>
      {children}
    </Stack>
  );
}
