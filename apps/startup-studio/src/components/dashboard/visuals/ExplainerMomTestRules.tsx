'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

type Rule = { id: string; title: string; blurb: string };

type Props = {
  id: string;
  ariaLabel: string;
  caption?: string;
  rules?: Rule[];
};

const DEFAULT_RULES: Rule[] = [
  {
    id: 'past',
    title: 'Past behavior only',
    blurb: 'Ask what they did last time — never “would you buy?”',
  },
  {
    id: 'talk',
    title: 'Talk ≤ 35%',
    blurb: 'Founder listens; pitch leakage fails the interview',
  },
  {
    id: 'anchor',
    title: 'Hard anchors',
    blurb: 'Capture $ / hrs / named tool failure on every pass',
  },
  {
    id: 'source',
    title: 'Source required',
    blurb: 'Notes or transcript must exist before a pass counts',
  },
];

export function ExplainerMomTestRules({
  id,
  ariaLabel,
  caption,
  rules = DEFAULT_RULES,
}: Props) {
  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%', maxWidth: 760 }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 1.5,
          p: 2,
          borderRadius: 2,
          background: 'linear-gradient(160deg, rgba(245,158,11,0.08), rgba(15,23,42,0.03))',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        {rules.map((rule) => (
          <Stack
            key={rule.id}
            spacing={0.5}
            sx={{
              p: 1.5,
              borderRadius: 1.5,
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Typography variant="subtitle2" fontWeight={700}>
              {rule.title}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {rule.blurb}
            </Typography>
          </Stack>
        ))}
      </Box>
      {caption ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}
