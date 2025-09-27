// @ts-nocheck
"use client";

import * as React from 'react';
import { Card, CardContent, Stack, Typography, Box } from '@mui/material';
import { CheckCircle } from '@mui/icons-material';

export type OnboardingStepCardProps = {
  stepNumber: string;
  title: string;
  description: string;
  icon?: React.ReactNode;
  ctaComponent?: React.ReactNode;
  disabled?: boolean;
  completed?: boolean;
};

export default function OnboardingStepCard(props: OnboardingStepCardProps) {
  const { stepNumber, title, description, icon, ctaComponent, disabled, completed } = props;
  return (
    <Card variant="outlined" sx={{ opacity: disabled ? 0.6 : 1, borderColor: completed ? 'success.main' : undefined }}>
      <CardContent>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
          <Box sx={{ 
            width: 36, 
            height: 36, 
            borderRadius: '50%', 
            bgcolor: completed ? 'success.main' : 'primary.main', 
            color: completed ? 'success.contrastText' : 'primary.contrastText', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            fontWeight: 700 
          }}>
            {completed ? <CheckCircle fontSize="small" /> : stepNumber}
          </Box>
          {icon ? <Box>{icon}</Box> : null}
          <Typography variant="h6">{title}</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {description}
        </Typography>
        {ctaComponent ? <Box>{ctaComponent}</Box> : null}
      </CardContent>
    </Card>
  );
}


