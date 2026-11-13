'use client';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ExplainerVisual } from './visuals/ExplainerVisual';

type Props = {
  id: string;
  title: string;
  whyItMatters: string;
  methodName: string;
  methodBlurb: string;
  example: string;
  pitfalls: string[];
  successMetric?: string;
  welcome?: {
    eyebrow: string;
    title: string;
    paragraphs: readonly string[];
  };
  visual: {
    type:
      | 'matrix_2x2'
      | 'radar_5'
      | 'ikigai'
      | 'flow_horizontal'
      | 'process_steps'
      | 'mom_test_rules'
      | 'none';
    id: string;
    ariaLabel: string;
    caption?: string;
    steps?: Array<{ id: string; title: string; blurb?: string }>;
    rules?: Array<{ id: string; title: string; blurb: string }>;
    quadrants?: Array<{ id: string; title: string; blurb?: string }>;
    xLabel?: string;
    yLabel?: string;
    highlightQuadrantId?: string;
  };
};

export function SectionExplainer({
  id,
  title,
  whyItMatters,
  methodName,
  methodBlurb,
  example,
  pitfalls,
  successMetric,
  welcome,
  visual,
}: Props) {
  return (
    <Box id={id} component="section">
      {welcome ? (
        <Paper
          id={`${id}-welcome`}
          variant="outlined"
          sx={{ p: { xs: 2, sm: 2.5 }, mb: 3, bgcolor: 'rgba(99, 102, 241, 0.04)' }}
        >
          <Typography
            variant="overline"
            color="primary"
            sx={{ letterSpacing: '0.06em', display: 'block', mb: 0.5 }}
          >
            {welcome.eyebrow}
          </Typography>
          <Typography variant="h5" fontWeight={700} gutterBottom>
            {welcome.title}
          </Typography>
          <Stack spacing={1.5}>
            {welcome.paragraphs.map((paragraph) => (
              <Typography key={paragraph.slice(0, 48)} variant="body1" color="text.secondary">
                {paragraph}
              </Typography>
            ))}
          </Stack>
        </Paper>
      ) : null}

      <Typography variant="h5" fontWeight={700} gutterBottom>
        {title}
      </Typography>
      <Typography variant="body1" sx={{ mb: 2 }}>
        {whyItMatters}
      </Typography>
      <Typography variant="subtitle2" color="primary.main" sx={{ mb: 0.5 }}>
        {methodName}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {methodBlurb}
      </Typography>
      <Box sx={{ mb: 3 }}>
        <ExplainerVisual
          id={visual.id}
          type={visual.type}
          ariaLabel={visual.ariaLabel}
          caption={visual.caption}
          steps={visual.steps}
          rules={visual.rules}
          quadrants={visual.quadrants}
          xLabel={visual.xLabel}
          yLabel={visual.yLabel}
          highlightQuadrantId={visual.highlightQuadrantId}
        />
      </Box>
      <Typography variant="subtitle2" gutterBottom>
        Example
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {example}
      </Typography>
      <Typography variant="subtitle2" gutterBottom>
        Watch outs
      </Typography>
      <Stack component="ul" spacing={0.5} sx={{ pl: 2, m: 0, mb: 2 }}>
        {pitfalls.map((item) => (
          <Typography key={item} component="li" variant="body2" color="text.secondary">
            {item}
          </Typography>
        ))}
      </Stack>
      {successMetric ? (
        <Typography variant="body2">
          <strong>Success signal:</strong> {successMetric}
        </Typography>
      ) : null}
    </Box>
  );
}
