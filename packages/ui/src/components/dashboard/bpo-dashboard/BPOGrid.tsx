// @ts-nocheck
import * as React from 'react';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import StatCard from '../components/StatCard';
import CustomizedDataGrid from '../components/CustomizedDataGrid';
import SessionsChart from '../components/SessionsChart';
import PageViewsBarChart from '../components/PageViewsBarChart';
import ChartUserByCountry from '../components/ChartUserByCountry';
import { kpiData } from './demo-data/kpiData';
import { agentPerformanceData } from './demo-data/agentPerformanceData';
import { interactionsData } from './demo-data/interactionsData';
import { alertsData } from './demo-data/alertsData';
import AgentStatusHeatmap from './AgentStatusHeatmap';
import Button from '@mui/material/Button';
import PredictiveAnalyticsSection from './PredictiveAnalyticsSection';
import Chip from '@mui/material/Chip';

const statusColors = {
  available: 'success',
  on_call: 'warning',
  wrap_up: 'info',
  break: 'error',
  offline: 'default',
};
const sentimentColors = {
  positive: 'success',
  negative: 'error',
  neutral: 'default',
};
const severityColors = {
  high: 'error',
  medium: 'warning',
  low: 'default',
};

// Example columns for agent performance
const agentColumns = [
  { field: 'name', headerName: 'Agent', flex: 1 },
  { field: 'team', headerName: 'Team', flex: 1 },
  {
    field: 'status',
    headerName: 'Status',
    flex: 1,
    renderCell: (params) => (
      <Chip
        label={params.value?.replace('_', ' ') || ''}
        color={statusColors[params.value] || 'default'}
        size="small"
        sx={{ minWidth: 80 }}
      />
    ),
  },
  { field: 'aht', headerName: 'AHT', flex: 1 },
  { field: 'csat', headerName: 'CSAT', flex: 1 },
  { field: 'fcr', headerName: 'FCR', flex: 1 },
  { field: 'escalationRate', headerName: 'Escalation %', flex: 1 },
  { field: 'adherence', headerName: 'Adherence %', flex: 1 },
  { field: 'qualityScore', headerName: 'Quality', flex: 1 },
  {
    field: 'coachingOpportunity',
    headerName: 'AI Action',
    flex: 1,
    renderCell: (params) =>
      params.value ? (
        <Button variant="outlined" color="warning" size="small">AI: Coach</Button>
      ) : null,
  },
];

const interactionColumns = [
  { field: 'customerId', headerName: 'Customer ID', flex: 1 },
  { field: 'agentName', headerName: 'Agent', flex: 1 },
  { field: 'type', headerName: 'Type', flex: 1 },
  { field: 'dateTime', headerName: 'Date/Time', flex: 1 },
  { field: 'duration', headerName: 'Duration', flex: 1 },
  { field: 'csat', headerName: 'CSAT', flex: 1 },
  {
    field: 'sentiment',
    headerName: 'Sentiment',
    flex: 1,
    renderCell: (params) => (
      <Chip
        label={params.value}
        color={sentimentColors[params.value] || 'default'}
        size="small"
        sx={{ minWidth: 80 }}
      />
    ),
  },
  { field: 'keywords', headerName: 'Keywords', flex: 1, valueGetter: (params) => Array.isArray(params?.row?.keywords) ? params.row.keywords.join(', ') : '' },
];

const alertColumns = [
  { field: 'alertType', headerName: 'Type', flex: 1 },
  { field: 'event', headerName: 'Event', flex: 1 },
  { field: 'affected', headerName: 'Affected', flex: 1, valueGetter: (params) => Array.isArray(params?.row?.affected) ? params.row.affected.join(', ') : '' },
  { field: 'timestamp', headerName: 'Time', flex: 1 },
  {
    field: 'severity',
    headerName: 'Severity',
    flex: 1,
    renderCell: (params) => (
      <Chip
        label={params.value}
        color={severityColors[params.value] || 'default'}
        size="small"
        sx={{ minWidth: 80 }}
      />
    ),
  },
  { field: 'status', headerName: 'Status', flex: 1 },
];

export default function BPOGrid() {
  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* KPI Cards */}
      <Typography component="h2" variant="h6" sx={{ mb: 2 }}>
        Real-Time Performance Overview
      </Typography>
      <Grid container spacing={2} columns={12} sx={{ mb: 2 }}>
        {kpiData.map((kpi, index) => (
          <Grid key={kpi.key} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard
              title={kpi.label}
              value={kpi.value}
              interval={kpi.target}
              trend={['up', 'down', 'neutral'].includes(kpi.trend) ? kpi.trend : 'neutral'}
              data={kpi.sparkline}
            />
          </Grid>
        ))}
      </Grid>
      {/* Agent Status Heatmap/Tile View */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle1">Live Agent Status & Availability</Typography>
        <AgentStatusHeatmap />
      </Paper>
      {/* Predictive Analytics Section */}
      <PredictiveAnalyticsSection />
      {/* Agent Performance DataGrid */}
      <Typography component="h2" variant="h6" sx={{ mb: 2 }}>
        Agent Performance
      </Typography>
      <Paper sx={{ p: 2, mb: 2 }}>
        <CustomizedDataGrid
          rows={agentPerformanceData.map((a, i) => ({ id: a.agentId || i, ...a }))}
          columns={agentColumns}
        />
      </Paper>
      {/* Customer Interactions DataGrid */}
      <Typography component="h2" variant="h6" sx={{ mb: 2 }}>
        Recent Customer Interactions
      </Typography>
      <Paper sx={{ p: 2, mb: 2 }}>
        <CustomizedDataGrid
          rows={interactionsData.map((i, idx) => ({ id: i.interactionId || idx, ...i }))}
          columns={interactionColumns}
        />
      </Paper>
      {/* Alerts DataGrid */}
      <Typography component="h2" variant="h6" sx={{ mb: 2 }}>
        Active Alerts
      </Typography>
      <Paper sx={{ p: 2, mb: 2 }}>
        <CustomizedDataGrid
          rows={alertsData.map((a, idx) => ({ id: a.alertId || idx, ...a }))}
          columns={alertColumns}
        />
      </Paper>
    </Box>
  );
} 