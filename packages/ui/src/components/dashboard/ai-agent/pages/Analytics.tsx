// @ts-nocheck
'use client';
import React from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Stack,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  BarChart,
  TrendingUp,
  TrendingDown,
  People,
  Chat,
  Schedule,
  Star,
  Download,
  Refresh,
  CalendarToday,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import StatCard from '../components/StatCard';
import { analyticsData, type AnalyticsData } from './demo-data/analyticsData';
import { shellPath, mergeAnalyticsData, type ShellPageProps } from './shell-page-props';

export type AnalyticsPageProps = ShellPageProps & {
  data?: Partial<AnalyticsData>;
  onRefresh?: () => void;
};

export default function Analytics({
  title = 'Analytics & Reports',
  subtitle = 'Monitor agent performance, track conversions, and generate insights',
  basePath = '/ai-agent/analytics',
  data: dataOverride,
  onRefresh,
}: AnalyticsPageProps = {}) {
  const router = useRouter();
  const analytics = mergeAnalyticsData(analyticsData, dataOverride);

  const handleNavigateToSubPage = (path: string) => {
    router.push(path);
  };

  const stats = [
    {
      title: 'Total Conversations',
      value: analytics.totalConversations.toLocaleString(),
      trend: 'up',
      trendValue: '+12.5%',
      interval: 'vs last month',
      data: [1200, 1350, 1420, 1580, 1650, 1720, 1800],
    },
    {
      title: 'Active Users',
      value: analytics.activeUsers.toLocaleString(),
      trend: 'up',
      trendValue: '+8.3%',
      interval: 'vs last month',
      data: [450, 480, 520, 550, 580, 610, 650],
    },
    {
      title: 'Response Time',
      value: `${analytics.avgResponseTime}s`,
      trend: 'down',
      trendValue: '-15.2%',
      interval: 'vs last month',
      data: [3.2, 3.0, 2.8, 2.7, 2.6, 2.5, 2.4],
    },
    {
      title: 'Customer Satisfaction',
      value: `${analytics.customerSatisfaction}%`,
      trend: 'up',
      trendValue: '+5.1%',
      interval: 'vs last month',
      data: [85, 86, 87, 88, 89, 90, 91],
    },
  ] as const;

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          {title}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {subtitle}
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={index}>
            <StatCard
              title={stat.title}
              value={stat.value}
              trend={stat.trend}
              trendValue={stat.trendValue}
              interval={stat.interval}
              data={[...stat.data]}
            />
          </Grid>
        ))}
      </Grid>

      {/* Quick Actions */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Quick Actions
        </Typography>
        <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', gap: 2 }}>
          <Button
            variant="contained"
            startIcon={<BarChart />}
            onClick={() => handleNavigateToSubPage(shellPath(basePath, 'performance'))}
          >
            Performance Dashboard
          </Button>
          <Button
            variant="outlined"
            startIcon={<People />}
            onClick={() => handleNavigateToSubPage(shellPath(basePath, 'leads'))}
          >
            Lead Metrics
          </Button>
          <Button
            variant="outlined"
            startIcon={<Download />}
            onClick={() => handleNavigateToSubPage(shellPath(basePath, 'reports'))}
          >
            Custom Reports
          </Button>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={onRefresh}
            disabled={!onRefresh}
          >
            Refresh Data
          </Button>
        </Stack>
      </Box>

      {/* Analytics Overview Cards */}
      <Grid container spacing={3}>
        {/* Performance Overview */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Performance Overview</Typography>
                <Chip label="Last 30 days" size="small" />
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Box>
                  <Typography variant="h4" color="primary">
                    {analytics.conversationVolume.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Conversations
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="h6" color="success.main">
                    +12.5%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    vs last month
                  </Typography>
                </Box>
              </Box>
              <Button
                variant="outlined"
                size="small"
                onClick={() => handleNavigateToSubPage(shellPath(basePath, 'performance'))}
              >
                View Details
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Lead Generation */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Lead Generation</Typography>
                <Chip label="Last 30 days" size="small" />
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Box>
                  <Typography variant="h4" color="primary">
                    {analytics.leadsGenerated}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Qualified Leads
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="h6" color="success.main">
                    +18.2%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    vs last month
                  </Typography>
                </Box>
              </Box>
              <Button
                variant="outlined"
                size="small"
                onClick={() => handleNavigateToSubPage(shellPath(basePath, 'leads'))}
              >
                View Details
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Agent Performance */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Agent Performance</Typography>
                <Chip label="This week" size="small" />
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Box>
                  <Typography variant="h4" color="primary">
                    {analytics.resolutionRate}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Resolution Rate
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="h6" color="success.main">
                    +5.1%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    vs last week
                  </Typography>
                </Box>
              </Box>
              <Button
                variant="outlined"
                size="small"
                onClick={() => handleNavigateToSubPage(shellPath(basePath, 'performance'))}
              >
                View Details
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Customer Satisfaction */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Customer Satisfaction</Typography>
                <Chip label="This month" size="small" />
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Box>
                  <Typography variant="h4" color="primary">
                    {analytics.customerSatisfaction}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Satisfaction Score
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="h6" color="success.main">
                    +2.3%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    vs last month
                  </Typography>
                </Box>
              </Box>
              <Button
                variant="outlined"
                size="small"
                onClick={() => handleNavigateToSubPage(shellPath(basePath, 'performance'))}
              >
                View Details
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
} 