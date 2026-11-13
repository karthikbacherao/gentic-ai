'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

type Step = { id: string; title: string; blurb?: string };

type Props = {
  id: string;
  ariaLabel: string;
  caption?: string;
  steps?: Step[];
};

const DEFAULT_ICP_STEPS: Step[] = [
  { id: 'define', title: 'Strict ICP', blurb: 'One-line sales definition' },
  { id: 'filters', title: 'Firmographics', blurb: 'Precision filters + buyer' },
  { id: 'behavior', title: 'Prior behavior', blurb: 'Observable, not vibes' },
  { id: 'hypothesis', title: 'H1 / H0', blurb: 'Falsifiable experiment' },
];

export function ExplainerProcessSteps({
  id,
  ariaLabel,
  caption,
  steps = DEFAULT_ICP_STEPS,
}: Props) {
  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%', maxWidth: 760 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        alignItems="stretch"
        sx={{
          p: 2,
          borderRadius: 2,
          background: 'linear-gradient(135deg, rgba(15,23,42,0.04), rgba(14,165,233,0.08))',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        {steps.map((step, index) => (
          <Box
            key={step.id}
            sx={{
              flex: 1,
              p: 1.5,
              borderRadius: 1.5,
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
              position: 'relative',
            }}
          >
            <Typography
              variant="caption"
              color="primary"
              fontWeight={700}
              sx={{ letterSpacing: '0.04em' }}
            >
              {String(index + 1).padStart(2, '0')}
            </Typography>
            <Typography variant="subtitle2" fontWeight={700} sx={{ mt: 0.5 }}>
              {step.title}
            </Typography>
            {step.blurb ? (
              <Typography variant="caption" color="text.secondary" display="block">
                {step.blurb}
              </Typography>
            ) : null}
          </Box>
        ))}
      </Stack>
      {caption ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}
