import type { SxProps, Theme } from '@mui/material/styles';

export type HomepageV3SpacingVariant = 'compact' | 'dense' | 'standard';

export type HomepageV3SectionBackground = 'solid' | 'subtleGradient' | 'dark';

export type TranscriptSentiment = 'positive' | 'neutral' | 'frustrated';

export type TranscriptLine = {
  id: string;
  role: 'user' | 'agent';
  text: string;
  sentiment?: TranscriptSentiment;
};

export type IndustryTabContent = {
  id: string;
  label: string;
  headline: string;
  narrative: string;
  featureHighlight: string;
  statLabel: string;
  statValue: string;
};

export type HomepageV3Sx = SxProps<Theme>;
