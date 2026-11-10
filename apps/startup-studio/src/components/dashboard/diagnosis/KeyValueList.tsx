'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export function KeyValueList({
  id,
  title,
  items,
}: {
  id: string;
  title?: string;
  items: Array<{ id: string; label: string; value: string }>;
}) {
  return (
    <Box id={id} component="section" sx={{ mb: 2 }}>
      {title ? (
        <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
          {title}
        </Typography>
      ) : null}
      <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1 }}>
        {items.map((item) => (
          <Box key={item.id} sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            <Typography component="dt" id={`${item.id}-label`} variant="body2" color="text.secondary">
              {item.label}
            </Typography>
            <Typography component="dd" id={item.id} variant="body2" fontWeight={600} sx={{ m: 0 }}>
              {item.value}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
