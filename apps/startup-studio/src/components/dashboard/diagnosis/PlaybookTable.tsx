'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export type PlaybookRow = {
  id: string;
  gap: string;
  channel: string;
  action: string;
};

export function PlaybookTable({
  id,
  title,
  rows,
}: {
  id: string;
  title?: string;
  rows: PlaybookRow[];
}) {
  if (!rows.length) {
    return (
      <Box id={id} sx={{ mb: 2 }}>
        {title ? (
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            {title}
          </Typography>
        ) : null}
        <Typography variant="body2" color="text.secondary">
          No execution gaps — no mitigations required.
        </Typography>
      </Box>
    );
  }

  return (
    <Box id={id} sx={{ mb: 2 }}>
      {title ? (
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          {title}
        </Typography>
      ) : null}
      <Box
        sx={{
          display: { xs: 'flex', md: 'grid' },
          flexDirection: 'column',
          gridTemplateColumns: { md: '1.1fr 1.2fr 1.7fr' },
          gap: 1,
        }}
      >
        <Box
          sx={{ display: { xs: 'none', md: 'contents' }, typography: 'caption', color: 'text.secondary' }}
        >
          <Typography variant="caption" fontWeight={700}>
            Gap
          </Typography>
          <Typography variant="caption" fontWeight={700}>
            Channel
          </Typography>
          <Typography variant="caption" fontWeight={700}>
            Action
          </Typography>
        </Box>
        {rows.map((row) => (
          <Box
            key={row.id}
            id={row.id}
            sx={{
              display: { xs: 'flex', md: 'contents' },
              flexDirection: 'column',
              gap: 0.5,
              p: { xs: 1.5, md: 0 },
              border: { xs: '1px solid', md: 'none' },
              borderColor: 'divider',
              borderRadius: 1.5,
            }}
          >
            <Typography variant="body2" fontWeight={700}>
              {row.gap}
            </Typography>
            <Typography variant="body2">{row.channel}</Typography>
            <Typography variant="body2" color="text.secondary">
              {row.action}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
