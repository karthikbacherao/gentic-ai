'use client';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';

export function ChipRow({
  id,
  title,
  chips,
}: {
  id: string;
  title?: string;
  chips: Array<{ id: string; label: string; tone?: 'default' | 'primary' | 'success' | 'warning' }>;
}) {
  return (
    <Box id={id} component="section" sx={{ mb: 2 }}>
      {title ? (
        <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
          {title}
        </Typography>
      ) : null}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {chips.map((chip) => (
          <Chip
            key={chip.id}
            id={chip.id}
            label={chip.label}
            color={chip.tone === 'default' || !chip.tone ? 'default' : chip.tone}
            variant="outlined"
          />
        ))}
      </Box>
    </Box>
  );
}
