// @ts-nocheck
"use client";

import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Chip,
  LinearProgress,
  Avatar,
  Divider,
  Alert,
  AlertTitle,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
} from '@mui/material';
import {
  BarChart,
  TrendingUp,
  TrendingDown,
  Warning,
  CheckCircle,
  Schedule,
  Storage,
  Message,
  Api,
  Person,
  CalendarToday,
  Download,
  FilterList,
} from '@mui/icons-material';
import { LineChart } from '@mui/x-charts/LineChart';
import { BarChart as MuiBarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import { DataGrid, GridColDef } from '@mui/x-data-grid';

interface UsageTrackingProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface UsageData {
  date: Date;
  conversations: number;
  apiCalls: number;
  storage: number;
  cost: number;
}

interface AgentUsage {
  id: string;
  name: string;
  conversations: number;
  apiCalls: number;
  storage: number;
  cost: number;
  status: 'active' | 'inactive';
}

const mockUsageData: UsageData[] = [
  { date: new Date('2024-01-01'), conversations: 120, apiCalls: 850, storage: 2.1, cost: 12.50 },
  { date: new Date('2024-01-02'), conversations: 145, apiCalls: 920, storage: 2.3, cost: 14.20 },
  { date: new Date('2024-01-03'), conversations: 98, apiCalls: 680, storage: 2.0, cost: 10.80 },
  { date: new Date('2024-01-04'), conversations: 167, apiCalls: 1100, storage: 2.5, cost: 16.40 },
  { date: new Date('2024-01-05'), conversations: 134, apiCalls: 890, storage: 2.2, cost: 13.60 },
  { date: new Date('2024-01-06'), conversations: 189, apiCalls: 1250, storage: 2.8, cost: 18.90 },
  { date: new Date('2024-01-07'), conversations: 156, apiCalls: 980, storage: 2.4, cost: 15.20 },
];

const mockAgentUsage: AgentUsage[] = [
  { id: '1', name: 'Customer Support Bot', conversations: 450, apiCalls: 3200, storage: 1.2, cost: 8.50, status: 'active' },
  { id: '2', name: 'Lead Qualification Agent', conversations: 320, apiCalls: 2100, storage: 0.8, cost: 6.20, status: 'active' },
  { id: '3', name: 'HR Assistant', conversations: 180, apiCalls: 1200, storage: 0.5, cost: 3.80, status: 'inactive' },
];

const mockStorageData = [
  { id: 0, value: 45, label: 'Documents' },
  { id: 1, value: 25, label: 'Images' },
  { id: 2, value: 20, label: 'Audio Files' },
  { id: 3, value: 10, label: 'Other' },
];

const agentUsageColumns: GridColDef[] = [
  {
    field: 'name',
    headerName: 'Agent Name',
    width: 250,
    renderCell: (params) => (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Avatar sx={{ width: 32, height: 32 }}>
          <Person />
        </Avatar>
        <Typography variant="body2">
          {params.value}
        </Typography>
      </Box>
    ),
  },
  {
    field: 'conversations',
    headerName: 'Conversations',
    width: 150,
    type: 'number',
    renderCell: (params) => params.value.toLocaleString(),
  },
  {
    field: 'apiCalls',
    headerName: 'API Calls',
    width: 150,
    type: 'number',
    renderCell: (params) => params.value.toLocaleString(),
  },
  {
    field: 'storage',
    headerName: 'Storage (GB)',
    width: 150,
    type: 'number',
  },
  {
    field: 'cost',
    headerName: 'Cost ($)',
    width: 120,
    type: 'number',
    renderCell: (params) => `$${params.value.toFixed(2)}`,
  },
  {
    field: 'status',
    headerName: 'Status',
    width: 120,
    renderCell: (params) => (
      <Chip
        label={params.value}
        color={params.value === 'active' ? 'success' : 'default'}
        size="small"
      />
    ),
  },
];

export default function UsageTracking({ variant = 'standard' }: UsageTrackingProps) {
  const [timeRange, setTimeRange] = React.useState('7d');
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;

  const handleTimeRangeChange = (event: SelectChangeEvent) => {
    setTimeRange(event.target.value);
  };

  const totalConversations = mockUsageData.reduce((sum, day) => sum + day.conversations, 0);
  const totalApiCalls = mockUsageData.reduce((sum, day) => sum + day.apiCalls, 0);
  const totalCost = mockUsageData.reduce((sum, day) => sum + day.cost, 0);
  const averageStorage = mockUsageData.reduce((sum, day) => sum + day.storage, 0) / mockUsageData.length;

  const usagePercentage = (totalConversations / 10000) * 100; // Assuming 10k limit for Pro plan

  return (
    <Box sx={{ p: spacing }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
        <Typography variant="h4">
          Usage Tracking
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Time Range</InputLabel>
            <Select
              value={timeRange}
              label="Time Range"
              onChange={handleTimeRangeChange}
            >
              <MenuItem value="7d">Last 7 days</MenuItem>
              <MenuItem value="30d">Last 30 days</MenuItem>
              <MenuItem value="90d">Last 90 days</MenuItem>
            </Select>
          </FormControl>
          <Button variant="outlined" startIcon={<Download />}>
            Export Data
          </Button>
        </Box>
      </Box>

      {/* Usage Alerts */}
      {usagePercentage > 80 && (
        <Alert severity="warning" sx={{ mb: spacing * 2 }}>
          <AlertTitle>High Usage Alert</AlertTitle>
          You've used {usagePercentage.toFixed(1)}% of your monthly conversation limit. Consider upgrading your plan.
        </Alert>
      )}

      {/* Usage Summary Cards */}
      <Grid container spacing={spacing} sx={{ mb: spacing * 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                  <Message />
                </Avatar>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Conversations
                  </Typography>
                  <Typography variant="h4">
                    {totalConversations.toLocaleString()}
                  </Typography>
                </Box>
              </Box>
              <LinearProgress
                variant="determinate"
                value={usagePercentage}
                sx={{ height: 6, borderRadius: 3 }}
              />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {usagePercentage.toFixed(1)}% of limit
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar sx={{ bgcolor: 'info.main', mr: 2 }}>
                  <Api />
                </Avatar>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    API Calls
                  </Typography>
                  <Typography variant="h4">
                    {totalApiCalls.toLocaleString()}
                  </Typography>
                </Box>
              </Box>
              <Typography variant="body2" color="text.secondary">
                This period
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar sx={{ bgcolor: 'success.main', mr: 2 }}>
                  <Storage />
                </Avatar>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Storage Used
                  </Typography>
                  <Typography variant="h4">
                    {averageStorage.toFixed(1)} GB
                  </Typography>
                </Box>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Average per day
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar sx={{ bgcolor: 'warning.main', mr: 2 }}>
                  <TrendingUp />
                </Avatar>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Total Cost
                  </Typography>
                  <Typography variant="h4">
                    ${totalCost.toFixed(2)}
                  </Typography>
                </Box>
              </Box>
              <Typography variant="body2" color="text.secondary">
                This period
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={spacing} sx={{ mb: spacing * 3 }}>
        <Grid item xs={12} lg={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Usage Trends
              </Typography>
              <Box sx={{ height: 300 }}>
                <LineChart
                  dataset={mockUsageData}
                  xAxis={[{ 
                    dataKey: 'date', 
                    scaleType: 'time'
                  }]}
                  series={[
                    {
                      dataKey: 'conversations',
                      label: 'Conversations',
                      color: 'primary.main',
                    },
                    {
                      dataKey: 'apiCalls',
                      label: 'API Calls',
                      color: 'secondary.main',
                    },
                  ]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Storage Breakdown
              </Typography>
              <Box sx={{ height: 300 }}>
                <PieChart
                  series={[
                    {
                      data: mockStorageData,
                      highlightScope: { faded: 'global', highlighted: 'item' },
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

      {/* Agent Usage Table */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Agent Usage Breakdown
          </Typography>
          <Box sx={{ height: 400 }}>
            <DataGrid
              rows={mockAgentUsage}
              columns={agentUsageColumns}
              initialState={{
                pagination: {
                  paginationModel: { page: 0, pageSize: 10 },
                },
              }}
              pageSizeOptions={[5, 10, 25]}
              disableRowSelectionOnClick
              sx={{
                border: 'none',
                '& .MuiDataGrid-cell': {
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                },
              }}
            />
          </Box>
        </CardContent>
      </Card>

      {/* Usage Insights */}
      <Grid container spacing={spacing} sx={{ mt: spacing * 2 }}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Usage Insights
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <TrendingUp color="success" sx={{ mr: 1 }} />
                <Typography variant="body2">
                  Conversation volume increased by 15% compared to last period
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <TrendingDown color="error" sx={{ mr: 1 }} />
                <Typography variant="body2">
                  API call efficiency improved by 8% (fewer calls per conversation)
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <CheckCircle color="success" sx={{ mr: 1 }} />
                <Typography variant="body2">
                  Storage usage is within optimal range
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recommendations
              </Typography>
              <Typography variant="body2" paragraph>
                Based on your usage patterns, we recommend:
              </Typography>
              <Box component="ul" sx={{ pl: 2 }}>
                <Typography component="li" variant="body2">
                  Consider upgrading to Enterprise plan for unlimited conversations
                </Typography>
                <Typography component="li" variant="body2">
                  Optimize API calls by implementing caching strategies
                </Typography>
                <Typography component="li" variant="body2">
                  Archive inactive agents to reduce storage costs
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
} 