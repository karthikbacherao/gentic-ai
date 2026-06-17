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
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  LinearProgress,
} from '@mui/material';
import {
  BarChart,
  TrendingUp,
  TrendingDown,
  Schedule,
  Star,
  Download,
  Refresh,
  CalendarToday,
  Speed,
  CheckCircle,
  Error,
  Warning,
} from '@mui/icons-material';
import { LineChart } from '@mui/x-charts/LineChart';
import { BarChart as MuiBarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import StatCard from '../components/StatCard';
import { analyticsData, type AnalyticsData } from './demo-data/analyticsData';
import { mergeAnalyticsData, type ShellPageProps } from './shell-page-props';

export type PerformanceDashboardProps = ShellPageProps & {
  data?: Partial<AnalyticsData>;
};

export default function PerformanceDashboard({
  title = 'Performance Dashboard',
  subtitle = 'Monitor agent response times, resolution rates, and satisfaction metrics',
  data: dataOverride,
}: PerformanceDashboardProps = {}) {
  const [timeRange, setTimeRange] = React.useState('30d');
  const analytics = mergeAnalyticsData(analyticsData, dataOverride);

  const performanceStats = [
    {
      title: 'Response Time',
      value: `${analytics.avgResponseTime}s`,
      trend: 'down',
      trendValue: '-15.2%',
      interval: 'vs last month',
      data: [3.2, 3.0, 2.8, 2.7, 2.6, 2.5, 2.4],
    },
    {
      title: 'Resolution Rate',
      value: `${analytics.resolutionRate}%`,
      trend: 'up',
      trendValue: '+5.1%',
      interval: 'vs last month',
      data: [82, 83, 84, 85, 86, 87, 87],
    },
    {
      title: 'Customer Satisfaction',
      value: `${analytics.customerSatisfaction}%`,
      trend: 'up',
      trendValue: '+2.3%',
      interval: 'vs last month',
      data: [88, 89, 89, 90, 90, 91, 91],
    },
    {
      title: 'Uptime',
      value: '99.9%',
      trend: 'up',
      trendValue: '+0.1%',
      interval: 'vs last month',
      data: [99.8, 99.8, 99.9, 99.9, 99.9, 99.9, 99.9],
    },
  ] as const;

  const conversationTrendsData = analytics.conversationTrends.map(item => ({
    date: new Date(item.date),
    conversations: item.conversations,
    users: item.users,
    satisfaction: item.satisfaction,
  }));

  const hourlyActivityData = analytics.hourlyActivity.map(item => ({
    hour: `${item.hour}:00`,
    conversations: item.conversations,
    users: item.users,
  }));

  const topicData = analytics.topConversationTopics.map(item => ({
    id: item.topic,
    value: item.count,
    label: item.topic,
  }));

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Performance Dashboard
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Monitor agent performance metrics and system health
        </Typography>
        
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Time Range</InputLabel>
            <Select
              value={timeRange}
              label="Time Range"
              onChange={(e) => setTimeRange(e.target.value)}
            >
              <MenuItem value="7d">Last 7 days</MenuItem>
              <MenuItem value="30d">Last 30 days</MenuItem>
              <MenuItem value="90d">Last 90 days</MenuItem>
              <MenuItem value="1y">Last year</MenuItem>
            </Select>
          </FormControl>
          
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            size="small"
          >
            Refresh
          </Button>
          
          <Button
            variant="outlined"
            startIcon={<Download />}
            size="small"
          >
            Export
          </Button>
        </Stack>
      </Box>

      {/* Performance Stats */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {performanceStats.map((stat, index) => (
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

      {/* Charts Row 1 */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Conversation Trends */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Conversation Trends</Typography>
                <Chip label="Last 7 days" size="small" />
              </Box>
              <Box sx={{ height: 300 }}>
                <LineChart
                  dataset={conversationTrendsData}
                  xAxis={[{ dataKey: 'date', scaleType: 'time' }]}
                  series={[
                    {
                      dataKey: 'conversations',
                      label: 'Conversations',
                      color: 'primary.main',
                    },
                    {
                      dataKey: 'users',
                      label: 'Active Users',
                      color: 'secondary.main',
                    },
                  ]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Topic Distribution */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Conversation Topics
              </Typography>
              <Box sx={{ height: 300 }}>
                <PieChart
                  series={[
                    {
                      data: topicData,
                      highlightScope: { fade: 'global', highlighted: 'item' },
                      faded: { innerRadius: 30, additionalRadius: -30, color: 'gray' },
                    },
                  ]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts Row 2 */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Hourly Activity */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Hourly Activity
              </Typography>
              <Box sx={{ height: 300 }}>
                <MuiBarChart
                  dataset={hourlyActivityData}
                  xAxis={[{ dataKey: 'hour', scaleType: 'band' }]}
                  series={[
                    {
                      dataKey: 'conversations',
                      label: 'Conversations',
                      color: 'primary.main',
                    },
                  ]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Agent Performance */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Agent Performance
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Agent</TableCell>
                      <TableCell>Conversations</TableCell>
                      <TableCell>Resolution Rate</TableCell>
                      <TableCell>Avg Response</TableCell>
                      <TableCell>Satisfaction</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(analytics.agentPerformance ?? []).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5}>
                          <Typography variant="body2" color="text.secondary">
                            No agent activity logged yet.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      analytics.agentPerformance.map((agent, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Typography variant="body2" fontWeight="medium">
                            {agent.agentName}
                          </Typography>
                        </TableCell>
                        <TableCell>{agent.conversations.toLocaleString()}</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <LinearProgress
                              variant="determinate"
                              value={agent.resolutionRate}
                              sx={{ width: 60, height: 6 }}
                            />
                            <Typography variant="body2">{agent.resolutionRate}%</Typography>
                          </Box>
                        </TableCell>
                        <TableCell>{agent.avgResponseTime}s</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <Star sx={{ fontSize: 16, color: 'warning.main' }} />
                            <Typography variant="body2">{agent.satisfaction}%</Typography>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* System Health */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                System Health
              </Typography>
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Box sx={{ textAlign: 'center', p: 2 }}>
                    <CheckCircle sx={{ fontSize: 40, color: 'success.main', mb: 1 }} />
                    <Typography variant="h6" color="success.main">
                      Operational
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      All systems normal
                    </Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Box sx={{ textAlign: 'center', p: 2 }}>
                    <Speed sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
                    <Typography variant="h6" color="primary.main">
                      99.9%
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Uptime
                    </Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Box sx={{ textAlign: 'center', p: 2 }}>
                    <Schedule sx={{ fontSize: 40, color: 'info.main', mb: 1 }} />
                    <Typography variant="h6" color="info.main">
                      2.4s
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Avg Response Time
                    </Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Box sx={{ textAlign: 'center', p: 2 }}>
                    <TrendingUp sx={{ fontSize: 40, color: 'success.main', mb: 1 }} />
                    <Typography variant="h6" color="success.main">
                      +12.5%
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Performance
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
} 