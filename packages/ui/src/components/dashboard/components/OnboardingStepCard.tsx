// @ts-nocheck
"use client";

import * as React from 'react';
import { Card, CardContent, Stack, Typography, Box, CircularProgress } from '@mui/material';
import { CheckCircle } from '@mui/icons-material';

export type OnboardingStepCardProps = {
  stepNumber: string;
  title: string;
  description: string;
  icon?: React.ReactNode;
  ctaComponent?: React.ReactNode;
  disabled?: boolean;
  completed?: boolean;
  /** Background work still running after the step is marked complete. */
  processing?: boolean;
  /** Subtle status line shown below the CTA while processing (step stays green). */
  processingNote?: React.ReactNode;
};

export default function OnboardingStepCard(props: OnboardingStepCardProps) {
  const { stepNumber, title, description, icon, ctaComponent, disabled, completed, processing, processingNote } = props;
  const stepBadgeColor = completed ? 'success.main' : 'primary.main';
  const stepBadgeFg = completed ? 'success.contrastText' : 'primary.contrastText';

  return (
    <Card
      variant="outlined"
      sx={{
        opacity: disabled ? 0.6 : 1,
        borderColor: completed ? 'success.main' : undefined,
      }}
    >
      <CardContent>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
          <Box sx={{ 
            width: 36, 
            height: 36, 
            borderRadius: '50%', 
            bgcolor: stepBadgeColor,
            color: stepBadgeFg,
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            fontWeight: 700 
          }}>
            {completed ? (
              <CheckCircle fontSize="small" />
            ) : (
              stepNumber
            )}
          </Box>
          {icon ? <Box>{icon}</Box> : null}
          <Typography variant="h6">{title}</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {description}
        </Typography>
        {ctaComponent ? <Box>{ctaComponent}</Box> : null}
        {processing && processingNote ? (
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1.5, color: 'success.main' }}>
            <CircularProgress size={12} color="inherit" />
            <Typography variant="caption" component="span" sx={{ color: 'success.main', opacity: 0.9 }}>
              {processingNote}
            </Typography>
          </Stack>
        ) : null}
      </CardContent>
    </Card>
  );
}


