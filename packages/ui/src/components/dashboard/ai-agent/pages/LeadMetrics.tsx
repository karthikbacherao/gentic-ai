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
  Avatar,
} from '@mui/material';
import {
  People,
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
  Business,
  Email,
  Phone,
  LocationOn,
} from '@mui/icons-material';
import { LineChart } from '@mui/x-charts/LineChart';
import { BarChart as MuiBarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import StatCard from '../components/StatCard';
import { analyticsData, type AnalyticsData } from './demo-data/analyticsData';
import { mergeAnalyticsData, type ShellPageProps } from './shell-page-props';

export type LeadMetricsProps = ShellPageProps & {
  data?: Partial<AnalyticsData>;
};

export default function LeadMetrics({
  title = 'Lead Metrics',
  subtitle = 'Track widget engagement, session starts, and conversion-style events',
  data: dataOverride,
}: LeadMetricsProps = {}) {
  const analytics = mergeAnalyticsData(analyticsData, dataOverride);
  const [timeRange, setTimeRange] = React.useState('30d');

  const leadStats = [
    {
      title: 'Total Leads',
      value: analytics.leadsGenerated.toLocaleString(),
      trend: 'up',
      trendValue: '+18.2%',
      interval: 'vs last month',
      data: [89, 94, 101, 112, 118, 124, 131],
    },
    {
      title: 'Qualified Leads',
      value: '892',
      trend: 'up',
      trendValue: '+15.7%',
      interval: 'vs last month',
      data: [65, 68, 72, 78, 82, 87, 92],
    },
    {
      title: 'Conversion Rate',
      value: '71.5%',
      trend: 'up',
      trendValue: '+2.1%',
      interval: 'vs last month',
      data: [69.4, 70.1, 70.8, 71.2, 71.5, 71.8, 71.5],
    },
    {
      title: 'Avg Lead Value',
      value: '$2,450',
      trend: 'up',
      trendValue: '+8.9%',
      interval: 'vs last month',
      data: [2200, 2250, 2300, 2350, 2400, 2420, 2450],
    },
  ] as const;

  const leadMetricsData = analytics.leadMetrics.map(item => ({
    date: new Date(item.date),
    leads: item.leads,
    qualifiedLeads: item.qualifiedLeads,
    conversionRate: item.conversionRate,
  }));

  const leadSources = [
    { source: 'Website Chat', leads: 456, percentage: 36.6 },
    { source: 'Contact Form', leads: 234, percentage: 18.8 },
    { source: 'Phone Inquiries', leads: 189, percentage: 15.2 },
    { source: 'Email Campaigns', leads: 167, percentage: 13.4 },
    { source: 'Social Media', leads: 145, percentage: 11.6 },
    { source: 'Referrals', leads: 56, percentage: 4.5 },
  ];

  const leadStages = [
    { stage: 'New', count: 234, percentage: 18.8 },
    { stage: 'Contacted', count: 189, percentage: 15.2 },
    { stage: 'Qualified', count: 156, percentage: 12.5 },
    { stage: 'Proposal', count: 98, percentage: 7.9 },
    { stage: 'Negotiation', count: 67, percentage: 5.4 },
    { stage: 'Closed Won', count: 503, percentage: 40.3 },
  ];

  const recentLeads = [
    {
      id: 'L-001',
      name: 'John Smith',
      company: 'TechCorp Inc.',
      email: 'john.smith@techcorp.com',
      phone: '+1 (555) 123-4567',
      source: 'Website Chat',
      value: '$5,000',
      status: 'Qualified',
      date: '2024-01-15',
    },
    {
      id: 'L-002',
      name: 'Sarah Johnson',
      company: 'Marketing Solutions',
      email: 'sarah.j@marketingsolutions.com',
      phone: '+1 (555) 234-5678',
      source: 'Contact Form',
      value: '$3,200',
      status: 'Contacted',
      date: '2024-01-14',
    },
    {
      id: 'L-003',
      name: 'Mike Davis',
      company: 'StartupXYZ',
      email: 'mike.davis@startupxyz.com',
      phone: '+1 (555) 345-6789',
      source: 'Phone Inquiries',
      value: '$8,500',
      status: 'Proposal',
      date: '2024-01-13',
    },
    {
      id: 'L-004',
      name: 'Lisa Wilson',
      company: 'Enterprise Corp',
      email: 'lisa.wilson@enterprise.com',
      phone: '+1 (555) 456-7890',
      source: 'Email Campaigns',
      value: '$12,000',
      status: 'Negotiation',
      date: '2024-01-12',
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'New': return 'default';
      case 'Contacted': return 'info';
      case 'Qualified': return 'warning';
      case 'Proposal': return 'primary';
      case 'Negotiation': return 'secondary';
      case 'Closed Won': return 'success';
      default: return 'default';
    }
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Lead Metrics
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Track lead generation, qualification, and conversion performance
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

      {/* Lead Stats */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {leadStats.map((stat, index) => (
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
        {/* Lead Trends */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Lead Generation Trends</Typography>
                <Chip label="Last 7 days" size="small" />
              </Box>
              <Box sx={{ height: 300 }}>
                <LineChart
                  dataset={leadMetricsData}
                  xAxis={[{ dataKey: 'date', scaleType: 'time' }]}
                  series={[
                    {
                      dataKey: 'leads',
                      label: 'Total Leads',
                      color: 'primary.main',
                    },
                    {
                      dataKey: 'qualifiedLeads',
                      label: 'Qualified Leads',
                      color: 'success.main',
                    },
                  ]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Lead Sources */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Lead Sources
              </Typography>
              <Box sx={{ height: 300 }}>
                <PieChart
                  series={[
                    {
                      data: leadSources.map(item => ({
                        id: item.source,
                        value: item.leads,
                        label: item.source,
                      })),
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
        {/* Lead Stages */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Lead Pipeline
              </Typography>
              <Box sx={{ height: 300 }}>
                <MuiBarChart
                  dataset={leadStages}
                  xAxis={[{ dataKey: 'stage', scaleType: 'band' }]}
                  series={[
                    {
                      dataKey: 'count',
                      label: 'Leads',
                      color: 'primary.main',
                    },
                  ]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Conversion Funnel */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Conversion Funnel
              </Typography>
              <Stack spacing={2}>
                {leadStages.map((stage, index) => (
                  <Box key={index}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body2">{stage.stage}</Typography>
                      <Typography variant="body2">{stage.count} ({stage.percentage}%)</Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={stage.percentage}
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Recent Leads Table */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Recent Leads</Typography>
                <Button variant="outlined" size="small">
                  View All
                </Button>
              </Box>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Lead</TableCell>
                      <TableCell>Company</TableCell>
                      <TableCell>Contact</TableCell>
                      <TableCell>Source</TableCell>
                      <TableCell>Value</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Date</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {recentLeads.map((lead, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar sx={{ width: 32, height: 32, fontSize: '0.875rem' }}>
                              {lead.name.split(' ').map(n => n[0]).join('')}
                            </Avatar>
                            <Box>
                              <Typography variant="body2" fontWeight="medium">
                                {lead.name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {lead.id}
                              </Typography>
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <Business sx={{ fontSize: 16, color: 'text.secondary' }} />
                            <Typography variant="body2">{lead.company}</Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                              <Email sx={{ fontSize: 14, color: 'text.secondary' }} />
                              <Typography variant="body2" fontSize="0.75rem">{lead.email}</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <Phone sx={{ fontSize: 14, color: 'text.secondary' }} />
                              <Typography variant="body2" fontSize="0.75rem">{lead.phone}</Typography>
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip label={lead.source} size="small" variant="outlined" />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight="medium" color="success.main">
                            {lead.value}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={lead.status} 
                            size="small" 
                            color={getStatusColor(lead.status) as any}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {new Date(lead.date).toLocaleDateString()}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
} 