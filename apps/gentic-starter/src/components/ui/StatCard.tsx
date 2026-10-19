'use client';

import * as React from 'react';
import { Box, Card, CardContent, Chip, Stack, Typography } from '@mui/material';

export type StatCardProps = {
  title: string;
  value: string;
  interval?: string;
  trend?: 'up' | 'down' | 'neutral';
};

export default function StatCard({ title, value, interval, trend = 'neutral' }: StatCardProps) {
  const trendColor = trend === 'up' ? 'success' : trend === 'down' ? 'error' : 'default';

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={1}>
          <Typography variant="body2" color="text.secondary">
            {title}
          </Typography>
          <Typography variant="h4" component="p">
            {value}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {interval ? (
              <Typography variant="caption" color="text.secondary">
                {interval}
              </Typography>
            ) : null}
            {trend !== 'neutral' ? (
              <Chip size="small" color={trendColor} label={trend === 'up' ? 'Up' : 'Down'} variant="outlined" />
            ) : null}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
