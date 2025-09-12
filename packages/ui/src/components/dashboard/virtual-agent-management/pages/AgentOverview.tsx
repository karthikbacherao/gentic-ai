// @ts-nocheck
import React from 'react';
import { Grid, Box } from '@mui/material';
import {
  KPICard,
  DashboardHeader,
  LineChart,
  BarChart,
  FunnelChart,
  SectionContainer,
} from '../components/common';
import {
  SmartToy,
  TrendingUp,
  Psychology,
  Speed,
} from '@mui/icons-material';

const AgentOverview: React.FC = () => {
  // Sample data for charts
  const performanceData = [
    { month: 'Jan', activeAgents: 45, totalInteractions: 1200, avgResponseTime: 2.3 },
    { month: 'Feb', activeAgents: 52, totalInteractions: 1350, avgResponseTime: 2.1 },
    { month: 'Mar', activeAgents: 48, totalInteractions: 1280, avgResponseTime: 2.4 },
    { month: 'Apr', activeAgents: 61, totalInteractions: 1580, avgResponseTime: 1.9 },
    { month: 'May', activeAgents: 58, totalInteractions: 1450, avgResponseTime: 2.0 },
    { month: 'Jun', activeAgents: 65, totalInteractions: 1720, avgResponseTime: 1.8 },
  ];

  const funnelData = [
    { name: 'Total Interactions', value: 1720, color: '#8884d8' },
    { name: 'Successful Responses', value: 1548, color: '#82ca9d' },
    { name: 'User Satisfaction', value: 1393, color: '#ffc658' },
    { name: 'Resolved Issues', value: 1254, color: '#ff7300' },
  ];

  const agentTypesData = [
    { type: 'Customer Support', count: 25, color: '#8884d8' },
    { type: 'Sales Assistant', count: 18, color: '#82ca9d' },
    { type: 'Technical Support', count: 12, color: '#ffc658' },
    { type: 'Data Analyst', count: 8, color: '#ff7300' },
    { type: 'Content Creator', count: 2, color: '#8dd1e1' },
  ];

  const lineChartXAxis = [
    {
      scaleType: 'point',
      data: performanceData.map(d => d.month),
      height: 24,
    },
  ];

  const lineChartSeries = [
    {
      id: 'activeAgents',
      label: 'Active Agents',
      data: performanceData.map(d => d.activeAgents),
      curve: 'linear',
    },
    {
      id: 'totalInteractions',
      label: 'Total Interactions',
      data: performanceData.map(d => d.totalInteractions),
      curve: 'linear',
    },
  ];

  const barChartXAxis = [
    {
      scaleType: 'band',
      data: agentTypesData.map(d => d.type),
      height: 24,
    },
  ];

  const barChartSeries = [
    {
      id: 'count',
      label: 'Agent Count',
      data: agentTypesData.map(d => d.count),
    },
  ];

  return (
    <Box sx={{ p: 3 }}>
      <DashboardHeader
        title="Virtual Agent Overview"
        description="Monitor and manage your AI agents performance and interactions"
        showDatePicker
        spacing="standard"
      />

      {/* KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KPICard
            title="Total Agents"
            value="65"
            trend="+12%"
            icon={<SmartToy />}
            color="primary"
            spacing="standard"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KPICard
            title="Active Agents"
            value="58"
            trend="+8%"
            icon={<TrendingUp />}
            color="success"
            spacing="standard"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KPICard
            title="Avg Response Time"
            value="1.8s"
            trend="-15%"
            icon={<Speed />}
            color="info"
            spacing="standard"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KPICard
            title="Success Rate"
            value="94.2%"
            trend="+3%"
            icon={<Psychology />}
            color="warning"
            spacing="standard"
          />
        </Grid>
      </Grid>

      {/* Charts Section */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <SectionContainer
            title="Performance Trends"
            subtitle="Agent activity and interaction metrics over time"
            spacing="standard"
          >
            <LineChart
              data={performanceData}
              xAxis={lineChartXAxis}
              series={lineChartSeries}
              title="Agent Performance Trends"
              height={400}
              spacing="standard"
            />
          </SectionContainer>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <SectionContainer
            title="Conversion Funnel"
            subtitle="User interaction flow and success rates"
            spacing="standard"
          >
            <FunnelChart
              data={funnelData}
              title="Interaction Funnel"
              height={400}
              spacing="standard"
            />
          </SectionContainer>
        </Grid>
        <Grid size={{ xs: 12 }}>
          <SectionContainer
            title="Agent Distribution"
            subtitle="Breakdown of agents by type and function"
            spacing="standard"
          >
            <BarChart
              data={agentTypesData}
              xAxis={barChartXAxis}
              series={barChartSeries}
              title="Agent Types Distribution"
              height={300}
              spacing="standard"
            />
          </SectionContainer>
        </Grid>
      </Grid>
    </Box>
  );
};

export default AgentOverview; 