// @ts-nocheck
"use client";

import * as React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { LineChart } from '@mui/x-charts/LineChart';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import TrendingFlatIcon from '@mui/icons-material/TrendingFlat';

export interface StatCardProps {
  title: string;
  value: string;
  interval: string;
  trend: 'up' | 'down' | 'neutral';
  trendValue?: string;
  data: number[];
  color?: string;
  icon?: React.ReactNode;
}

const getTrendIcon = (trend: 'up' | 'down' | 'neutral') => {
  switch (trend) {
    case 'up':
      return <TrendingUpIcon sx={{ color: 'success.main' }} />;
    case 'down':
      return <TrendingDownIcon sx={{ color: 'error.main' }} />;
    default:
      return <TrendingFlatIcon sx={{ color: 'text.secondary' }} />;
  }
};

const getTrendColor = (trend: 'up' | 'down' | 'neutral') => {
  switch (trend) {
    case 'up':
      return 'success.main';
    case 'down':
      return 'error.main';
    default:
      return 'text.secondary';
  }
};

export default function StatCard({
  title,
  value,
  interval,
  trend,
  trendValue,
  data,
  color = 'primary.main',
  icon,
}: StatCardProps) {
  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        '&:hover': {
          boxShadow: (theme) => theme.shadows[8],
          transform: 'translateY(-2px)',
          transition: 'all 0.2s ease-in-out',
        },
      }}
    >
      <CardContent sx={{ flexGrow: 1, p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            {title}
          </Typography>
          {icon && (
            <Box sx={{ color }}>
              {icon}
            </Box>
          )}
        </Box>
        
        <Typography variant="h4" component="div" sx={{ fontWeight: 700, mb: 1 }}>
          {value}
        </Typography>
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          {getTrendIcon(trend)}
          <Typography
            variant="body2"
            sx={{ color: getTrendColor(trend), fontWeight: 500 }}
          >
            {trendValue || `${trend === 'up' ? '+' : trend === 'down' ? '-' : ''}12%`}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {interval}
          </Typography>
        </Box>
        
        <Box sx={{ height: 60, width: '100%' }}>
          <LineChart
            series={[
              {
                data,
                area: true,
                color,
                showMark: false,
              },
            ]}
            height={60}
            margin={{ top: 5, bottom: 5, left: 5, right: 5 }}
            xAxis={[{ scaleType: 'point', data: Array.from({ length: data.length }, (_, i) => i) }]}
            sx={{
              '.MuiLineElement-root': {
                strokeWidth: 2,
              },
              '.MuiAreaElement-root': {
                fill: `${color}20`,
              },
            }}
          />
        </Box>
      </CardContent>
    </Card>
  );
} 