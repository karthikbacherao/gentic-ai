'use client';

import React from 'react';
import { Box, Button, Chip, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { motion } from 'framer-motion';
import AuraVisualizer from './AuraVisualizer';

export type VoiceTone = 'professional' | 'friendly' | 'humorous';

function baseLevelForTone(tone: VoiceTone): number {
  switch (tone) {
    case 'professional':
      return 0.34;
    case 'friendly':
      return 0.46;
    default:
      return 0.58;
  }
}

export type AgentTemplateCardProps = {
  templateId: string;
  typeLabel: string;
  featureChips: readonly string[];
  tryDemoLabel: string;
  toneLabels: readonly string[];
  /** Optional hook when user starts a mini-demo */
  onTryDemo?: (templateId: string, tone: VoiceTone) => void;
};

export default function AgentTemplateCard({
  templateId,
  typeLabel,
  featureChips,
  tryDemoLabel,
  toneLabels,
  onTryDemo,
}: AgentTemplateCardProps) {
  const [tone, setTone] = React.useState<VoiceTone>('professional');
  const [auraLevel, setAuraLevel] = React.useState(0.36);
  const [demoUntil, setDemoUntil] = React.useState(0);

  const base = baseLevelForTone(tone);

  React.useEffect(() => {
    const id = window.setInterval(() => {
      const t = Date.now() / 1000;
      const demoActive = Date.now() < demoUntil;
      const organic = Math.sin(t * 1.12) * 0.07 + Math.sin(t * 0.41) * 0.045;
      const jitter = (Math.random() - 0.5) * 0.032;
      const speakWave = demoActive ? Math.sin(t * 6.4) * 0.09 : 0;
      const boosted = demoActive ? 0.26 + speakWave : 0;
      const next = base + organic + jitter + boosted;
      setAuraLevel(Math.min(0.98, Math.max(0.18, next)));
    }, 96);
    return () => window.clearInterval(id);
  }, [base, demoUntil]);

  const handleTryDemo = () => {
    setDemoUntil(Date.now() + 6500);
    onTryDemo?.(templateId, tone);
  };

  return (
    <motion.div whileHover={{ scale: 1.02 }} transition={{ type: 'spring', stiffness: 420, damping: 28 }}>
      <Box
        sx={(theme) => ({
          height: '100%',
          borderRadius: 3,
          p: 2.5,
          bgcolor: 'background.paper',
          border: `1px solid ${alpha(theme.palette.divider, 0.9)}`,
          boxShadow: `0 2px 12px ${alpha(theme.palette.common.black, 0.06)}`,
          transition: 'box-shadow 0.25s ease, transform 0.25s ease',
          '&:hover': {
            boxShadow: `0 16px 40px ${alpha(theme.palette.common.black, 0.1)}`,
          },
        })}
      >
        <Stack spacing={2} sx={{ height: '100%' }}>
          <Typography variant="overline" color="primary" sx={{ fontWeight: 800, letterSpacing: 0.08 }}>
            Template
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.02em', minHeight: '3.2em' }}>
            {typeLabel}
          </Typography>

          <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, display: 'block', mb: 0.75 }}>
                Voice tone
              </Typography>
              <ToggleButtonGroup
                exclusive
                size="small"
                value={tone}
                onChange={(_, v) => v && setTone(v as VoiceTone)}
                aria-label="Voice tone"
                sx={{ flexWrap: 'wrap', gap: 0.5 }}
              >
                <ToggleButton value="professional" sx={{ textTransform: 'none', fontWeight: 700, px: 1.1, py: 0.5, fontSize: '0.7rem' }}>
                  {toneLabels[0]}
                </ToggleButton>
                <ToggleButton value="friendly" sx={{ textTransform: 'none', fontWeight: 700, px: 1.1, py: 0.5, fontSize: '0.7rem' }}>
                  {toneLabels[1]}
                </ToggleButton>
                <ToggleButton value="humorous" sx={{ textTransform: 'none', fontWeight: 700, px: 1.1, py: 0.5, fontSize: '0.7rem' }}>
                  {toneLabels[2]}
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>
            <Box sx={{ width: 112, height: 112, flexShrink: 0 }}>
              <AuraVisualizer level={auraLevel} size={112} />
            </Box>
          </Stack>

          <Button variant="contained" color="primary" onClick={handleTryDemo} sx={{ textTransform: 'none', fontWeight: 800 }}>
            {tryDemoLabel}
          </Button>

          <Stack direction="row" flexWrap="wrap" useFlexGap spacing={0.75} sx={{ mt: 'auto', pt: 1 }}>
            {featureChips.map((chip) => (
              <Chip key={chip} label={chip} size="small" variant="outlined" sx={{ fontWeight: 600 }} />
            ))}
          </Stack>
        </Stack>
      </Box>
    </motion.div>
  );
}
