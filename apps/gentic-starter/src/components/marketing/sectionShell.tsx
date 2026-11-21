'use client';

import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

type Props = {
  id: string;
  eyebrow?: string;
  title: string;
  children: ReactNode;
  tone?: 'default' | 'muted' | 'inverse';
};

export function SectionShell({ id, eyebrow, title, children, tone = 'default' }: Props) {
  const bgcolor =
    tone === 'muted' ? '#f1f5f9' : tone === 'inverse' ? '#0f172a' : 'background.default';
  const titleColor = tone === 'inverse' ? '#f8fafc' : 'text.primary';
  const eyebrowColor = tone === 'inverse' ? 'rgba(148,163,184,0.95)' : 'text.secondary';

  return (
    <Box
      id={id}
      component="section"
      sx={{
        py: { xs: 6, md: 9 },
        bgcolor,
        borderBottom: tone === 'inverse' ? 'none' : '1px solid',
        borderColor: 'divider',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={2.5} maxWidth={880}>
          {eyebrow ? (
            <Typography variant="overline" sx={{ color: eyebrowColor }}>
              {eyebrow}
            </Typography>
          ) : null}
          <Typography
            variant="h2"
            component="h2"
            sx={{
              fontSize: { xs: '1.65rem', md: '2.15rem' },
              fontWeight: 700,
              letterSpacing: '-0.03em',
              color: titleColor,
            }}
          >
            {title}
          </Typography>
          {children}
        </Stack>
      </Container>
    </Box>
  );
}
