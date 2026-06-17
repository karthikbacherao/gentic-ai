// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useRouter } from 'next/navigation';
import { BarChart, People } from '@mui/icons-material';
import { StatCard } from '@repo/ui/dashboard/ai-agent';
import { genticAnalyticsPage } from '@/cms/gentic-dashboard';
import { useObservabilitySummary } from '@/lib/gentic/observability/use-observability-ops';

const categoryIcons: Record<string, React.ReactNode> = {
  performance: <BarChart />,
  leads: <People />,
  reports: <BarChart />,
};

export default function AnalyticsHubClient() {
  const router = useRouter();
  const { authLoading, loading, error, summary } = useObservabilitySummary();

  if (authLoading || loading) {
    return <Typography color="text.secondary">Loading analytics…</Typography>;
  }

  const stats = [
    {
      title: 'Activity (7d)',
      value: String(summary.activityLast7d),
      trend: 'neutral',
      trendValue: '—',
      interval: 'events',
      data: Array.from({ length: 7 }, () => summary.activityLast7d),
    },
    {
      title: 'Widget events (7d)',
      value: String(summary.widgetEventsLast7d),
      trend: 'neutral',
      trendValue: '—',
      interval: 'events',
      data: Array.from({ length: 7 }, () => summary.widgetEventsLast7d),
    },
    {
      title: 'Sessions started (7d)',
      value: String(summary.sessionStartsLast7d),
      trend: 'up',
      trendValue: '—',
      interval: 'widget',
      data: Array.from({ length: 7 }, () => summary.sessionStartsLast7d),
    },
    {
      title: 'Usage cost (30d)',
      value: `$${summary.billingCostLast30d.toFixed(2)}`,
      trend: 'neutral',
      trendValue: '—',
      interval: 'TaskBilling',
      data: Array.from({ length: 7 }, () => summary.billingCostLast30d),
    },
  ] as const;

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          {genticAnalyticsPage.title}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {genticAnalyticsPage.subtitle}
        </Typography>
      </Box>

      {error ? (
        <Typography color="error" sx={{ mb: 2 }}>
          {error}
        </Typography>
      ) : null}

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard {...stat} data={[...stat.data]} />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        {genticAnalyticsPage.categories.map((category) => (
          <Grid key={category.id} size={{ xs: 12, sm: 6, lg: 4 }}>
            <Card
              sx={{ height: '100%', cursor: 'pointer', '&:hover': { boxShadow: 3 } }}
              onClick={() => router.push(category.path)}
            >
              <CardContent sx={{ textAlign: 'center', p: 3 }}>
                <Avatar sx={{ mx: 'auto', mb: 2 }}>{categoryIcons[category.id]}</Avatar>
                <Typography variant="h6" gutterBottom>
                  {category.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {category.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
