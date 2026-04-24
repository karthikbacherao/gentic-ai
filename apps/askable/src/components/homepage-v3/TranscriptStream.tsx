'use client';

import React from 'react';
import { Box, Stack, Typography } from '@mui/material';
import SentimentSatisfiedAltIcon from '@mui/icons-material/SentimentSatisfiedAlt';
import SentimentNeutralIcon from '@mui/icons-material/SentimentNeutral';
import SentimentVeryDissatisfiedIcon from '@mui/icons-material/SentimentVeryDissatisfied';
import { alpha } from '@mui/material/styles';
import type { HomepageV3SpacingVariant, HomepageV3Sx, TranscriptLine, TranscriptSentiment } from './types';
import { stackGap } from './spacing';

function SentimentIcon({ sentiment }: { sentiment?: TranscriptSentiment }) {
  if (sentiment === 'positive') {
    return <SentimentSatisfiedAltIcon fontSize="small" color="success" aria-hidden />;
  }
  if (sentiment === 'frustrated') {
    return <SentimentVeryDissatisfiedIcon fontSize="small" color="warning" aria-hidden />;
  }
  return <SentimentNeutralIcon fontSize="small" color="action" aria-hidden />;
}

export type TranscriptStreamProps = {
  lines: TranscriptLine[];
  variant?: HomepageV3SpacingVariant;
  maxHeight?: number | string;
  sx?: HomepageV3Sx;
};

export default function TranscriptStream({
  lines,
  variant = 'standard',
  maxHeight = 220,
  sx,
}: TranscriptStreamProps) {
  const gap = stackGap(variant);

  return (
    <Stack
      spacing={gap}
      sx={[
        {
          maxHeight,
          overflowY: 'auto',
          pr: 0.5,
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {lines.map((line) => (
        <Box
          key={line.id}
          sx={(theme) => ({
            alignSelf: line.role === 'user' ? 'flex-end' : 'flex-start',
            maxWidth: '92%',
            px: 1.5,
            py: 1,
            borderRadius: 2,
            bgcolor:
              line.role === 'user'
                ? alpha(theme.palette.primary.main, 0.12)
                : alpha(theme.palette.text.primary, 0.06),
            border: '1px solid',
            borderColor: alpha(theme.palette.divider, 0.9),
          })}
        >
          <Stack direction="row" spacing={1} alignItems="flex-start">
            {line.role === 'agent' && <SentimentIcon sentiment={line.sentiment} />}
            <Typography variant="body2" sx={{ lineHeight: 1.45 }}>
              {line.text}
            </Typography>
            {line.role === 'user' && <SentimentIcon sentiment={line.sentiment} />}
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}
