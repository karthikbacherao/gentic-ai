'use client';

import React from 'react';
import { Box, Stack, Typography } from '@mui/material';
import AuraVisualizer from './AuraVisualizer';
import LatencyBadge from './LatencyBadge';
import TranscriptStream from './TranscriptStream';
import InstantCallMeWidget from './InstantCallMeWidget';
import GlassCard from './GlassCard';
import type { HomepageV3SpacingVariant, HomepageV3Sx, TranscriptLine } from './types';
import { demoHomepageV3Transcript } from './demoTranscript';
import { stackGap } from './spacing';

export type NormDemoSectionProps = {
  variant?: HomepageV3SpacingVariant;
  title?: string;
  subtitle?: string;
  transcriptLines?: TranscriptLine[];
  /** Simulated latency for the badge when not wired to telemetry */
  demoLatencyMs?: number;
  onCallMe?: (phoneDigits: string) => Promise<void> | void;
  sx?: HomepageV3Sx;
};

export default function NormDemoSection({
  variant = 'standard',
  title = 'Experience the agent',
  subtitle = 'Watch the aura respond to speech, follow the transcript, and validate latency — then place a live demo call to your own phone.',
  transcriptLines = demoHomepageV3Transcript,
  demoLatencyMs = 420,
  onCallMe = async () => {
    await new Promise((r) => setTimeout(r, 600));
  },
  sx,
}: NormDemoSectionProps) {
  const gap = stackGap(variant);
  const [energy, setEnergy] = React.useState(0.45);

  React.useEffect(() => {
    const id = window.setInterval(() => {
      setEnergy(0.35 + Math.random() * 0.45);
    }, 900);
    return () => window.clearInterval(id);
  }, []);

  return (
    <Stack spacing={gap} sx={sx}>
      <Box>
        <Typography variant="h5" fontWeight={800}>
          {title}
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1, maxWidth: 720 }}>
          {subtitle}
        </Typography>
      </Box>

      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={variant === 'dense' ? 2 : 3} alignItems="stretch">
        <GlassCard variant={variant} display="emphasis" sx={{ flex: 1 }}>
          <Stack spacing={2} alignItems="center">
            <AuraVisualizer level={energy} size={variant === 'dense' ? 220 : 260} />
            <LatencyBadge latencyMs={demoLatencyMs} variant={variant} mode="demo" />
          </Stack>
        </GlassCard>

        <Stack spacing={variant === 'dense' ? 2 : 2.5} sx={{ flex: 1.2 }}>
          <GlassCard variant={variant}>
            <Typography variant="subtitle2" fontWeight={800} gutterBottom>
              Live transcript (sample)
            </Typography>
            <TranscriptStream lines={transcriptLines} variant={variant} maxHeight={260} />
          </GlassCard>
          <GlassCard variant={variant}>
            <InstantCallMeWidget variant={variant} onSubmit={onCallMe} />
          </GlassCard>
        </Stack>
      </Stack>
    </Stack>
  );
}
