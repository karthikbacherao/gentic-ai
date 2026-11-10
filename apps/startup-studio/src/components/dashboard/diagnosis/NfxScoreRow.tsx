'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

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
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
          gap: 1,
        }}
      >
        {items.map((item) => (
          <Box
            key={item.id}
            id={item.id}
            sx={{
              p: 1.5,
              borderRadius: 1.5,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'grey.50',
            }}
          >
            <Typography variant="caption" color="text.secondary">
              {item.label}
            </Typography>
            <Typography variant="h6" fontWeight={800}>
              {item.value}
            </Typography>
          </Box>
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
