'use client';

import React from 'react';
import { Box, Container } from '@mui/material';
import type { HomepageV3SectionBackground, HomepageV3SpacingVariant, HomepageV3Sx } from './types';
import { sectionVerticalPadding } from './spacing';

export type SectionWrapperProps = {
  children: React.ReactNode;
  /** Visual background treatment */
  background?: HomepageV3SectionBackground;
  /** Responsive padding density */
  variant?: HomepageV3SpacingVariant;
  maxWidth?: false | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  id?: string;
  component?: React.ElementType;
  sx?: HomepageV3Sx;
};

function backgroundSx(background: HomepageV3SectionBackground): HomepageV3Sx {
  switch (background) {
    case 'dark':
      return (theme) => ({
        bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.900',
        color: 'common.white',
      });
    case 'subtleGradient':
      return (theme) => ({
        background:
          theme.palette.mode === 'dark'
            ? `linear-gradient(180deg, ${theme.palette.background.default} 0%, ${theme.palette.grey[900]} 100%)`
            : `linear-gradient(180deg, ${theme.palette.grey[50]} 0%, ${theme.palette.background.paper} 55%, ${theme.palette.grey[100]} 100%)`,
      });
    default:
      return {
        bgcolor: 'background.default',
      };
  }
}

export default function SectionWrapper({
  children,
  background = 'solid',
  variant = 'standard',
  maxWidth = 'lg',
  id,
  component = 'section',
  sx,
}: SectionWrapperProps) {
  const py = sectionVerticalPadding(variant);

  return (
    <Box
      component={component}
      id={id}
      sx={[
        {
          py,
          width: '100%',
        },
        backgroundSx(background),
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      <Container maxWidth={maxWidth}>{children}</Container>
    </Box>
  );
}
