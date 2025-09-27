// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

export interface DashboardCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  variant?: 'outlined' | 'elevation';
  elevation?: number;
  sx?: any;
  headerAction?: React.ReactNode;
  contentPadding?: 'none' | 'normal' | 'dense';
}

const StyledCard = styled(Card, {
  shouldForwardProp: (prop) => !['contentPadding'].includes(prop as string),
})<{ contentPadding?: 'none' | 'normal' | 'dense' }>(({ theme, contentPadding = 'normal' }) => ({
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  ...(contentPadding === 'none' && {
    '& .MuiCardContent-root': {
      padding: 0,
      '&:last-child': {
        paddingBottom: 0,
      },
    },
  }),
  ...(contentPadding === 'dense' && {
    '& .MuiCardContent-root': {
      padding: theme.spacing(1.5),
      '&:last-child': {
        paddingBottom: theme.spacing(1.5),
      },
    },
  }),
}));

export default function DashboardCard({
  title,
  subtitle,
  children,
  variant = 'outlined',
  elevation = 0,
  sx,
  headerAction,
  contentPadding = 'normal',
}: DashboardCardProps) {
  const theme = useTheme();

  return (
    <StyledCard
      variant={variant}
      elevation={elevation}
      contentPadding={contentPadding}
      sx={{
        ...sx,
        ...(theme.sizing === 'dense' && {
          '& .MuiCardHeader-root': {
            padding: theme.spacing(1.5),
          },
          '& .MuiCardContent-root': {
            padding: theme.spacing(1.5),
            '&:last-child': {
              paddingBottom: theme.spacing(1.5),
            },
          },
        }),
        ...(theme.sizing === 'compact' && {
          '& .MuiCardHeader-root': {
            padding: theme.spacing(1),
          },
          '& .MuiCardContent-root': {
            padding: theme.spacing(1),
            '&:last-child': {
              paddingBottom: theme.spacing(1),
            },
          },
        }),
      }}
    >
      {(title || subtitle || headerAction) && (
        <CardHeader
          title={
            <Typography
              variant="h6"
              component="h3"
              sx={{
                fontSize: theme.sizing === 'dense' ? '1rem' : theme.sizing === 'compact' ? '0.875rem' : '1.125rem',
                fontWeight: 600,
              }}
            >
              {title}
            </Typography>
          }
          subheader={
            subtitle && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                }}
              >
                {subtitle}
              </Typography>
            )
          }
          action={headerAction}
          sx={{
            pb: subtitle ? 1 : 0,
          }}
        />
      )}
      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        {children}
      </CardContent>
    </StyledCard>
  );
} 