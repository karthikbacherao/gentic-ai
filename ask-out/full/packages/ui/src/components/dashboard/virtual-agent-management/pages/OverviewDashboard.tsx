// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { Grid, Box, Typography, Card, CardContent, List, ListItem, ListItemText, Chip, CircularProgress } from '@mui/material';
import { GridColDef } from '@mui/x-data-grid';
import {
  KPICard,
  DashboardHeader,
  DataTable,
  LineChart,
  SectionContainer,
  StatusBadge,
} from '../components/common';
import {
  TrendingUp,
  Psychology,
  Speed,
  AttachMoney,
  Chat,
} from '@mui/icons-material';
import {
  KpiData,
  AgentStatus,
  EscalationItem,
  InteractionPoint,
  fetchKpiData,
  fetchAgentStatusData,
  fetchEscalationQueueData,
  fetchInteractionVolumeData,
} from './demo-data/overviewData';
import { useUser } from '../context/UserContext';
import dayjs, { Dayjs } from 'dayjs';

const OverviewDashboard: React.FC = () => {
  const { userRole, hasPermission } = useUser();
  const [kpiData, setKpiData] = useState<KpiData[]>([]);
  const [agentStatusData, setAgentStatusData] = useState<AgentStatus[]>([]);
  const [escalationQueueData, setEscalationQueueData] = useState<EscalationItem[]>([]);
  const [interactionVolumeData, setInteractionVolumeData] = useState<InteractionPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState<Dayjs>(dayjs().subtract(30, 'day'));
  const [endDate, setEndDate] = useState<Dayjs>(dayjs());

  useEffect(() => {
    const loadData = async () => {
      try {
        const [kpi, agents, escalations, interactions] = await Promise.all([
          fetchKpiData(),
          fetchAgentStatusData(),
          fetchEscalationQueueData(),
          fetchInteractionVolumeData(),
        ]);

        setKpiData(kpi);
        setAgentStatusData(agents);
        setEscalationQueueData(escalations);
        setInteractionVolumeData(interactions);
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Filter KPI data based on user permissions
  const filteredKpiData = kpiData.filter(kpi => {
    const permissionMap: Record<string, string> = {
      'Containment Rate': 'view_containment_rate',
      'Resolution Rate': 'view_resolution_rate',
      'CSAT': 'view_csat',
      'Cost Savings & ROI': 'view_cost_savings',
      'Total Interactions': 'view_total_interactions',
    };
    return hasPermission(permissionMap[kpi.title] || 'view_total_interactions');
  });

  // DataGrid columns for agent status
  const agentStatusColumns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Agent Name',
      width: 200,
      flex: 1,
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
      renderCell: (params) => <StatusBadge status={params.value} />,
    },
    {
      field: 'healthMetric',
      headerName: 'Health',
      width: 100,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CircularProgress
            variant="determinate"
            value={params.value}
            size={20}
            sx={{
              color: params.value >= 90 ? 'success.main' : params.value >= 70 ? 'warning.main' : 'error.main',
            }}
          />
          <Typography variant="body2">{params.value}%</Typography>
        </Box>
      ),
    },
    {
      field: 'conversations',
      headerName: 'Active Conversations',
      width: 150,
    },
    {
      field: 'avgResponseTime',
      headerName: 'Avg Response',
      width: 120,
    },
    {
      field: 'lastActive',
      headerName: 'Last Active',
      width: 130,
    },
  ];

  // Chart data for interaction volume
  const lineChartXAxis = [
    {
      scaleType: 'point',
      data: interactionVolumeData.map(d => d.date),
      height: 24,
    },
  ];

  const lineChartSeries = [
    {
      id: 'volume',
      label: 'Total Interactions',
      data: interactionVolumeData.map(d => d.volume),
      curve: 'linear',
    },
    {
      id: 'successful',
      label: 'Successful',
      data: interactionVolumeData.map(d => d.successful),
      curve: 'linear',
    },
    {
      id: 'escalated',
      label: 'Escalated',
      data: interactionVolumeData.map(d => d.escalated),
      curve: 'linear',
    },
  ];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'error';
      case 'high':
        return 'warning';
      case 'medium':
        return 'info';
      case 'low':
        return 'default';
      default:
        return 'default';
    }
  };

  const getKpiIcon = (title: string) => {
    switch (title) {
      case 'Containment Rate':
        return <TrendingUp />;
      case 'Resolution Rate':
        return <Psychology />;
      case 'CSAT':
        return <Chat />;
      case 'Cost Savings & ROI':
        return <AttachMoney />;
      case 'Total Interactions':
        return <Chat />;
      default:
        return <TrendingUp />;
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <DashboardHeader
        title="Virtual Agent Overview"
        description="Real-time snapshot of the entire virtual agent ecosystem"
        showDatePicker
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        spacing="standard"
      />

      {/* KPIs Section */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {filteredKpiData.map((kpi, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
            <KPICard
              title={kpi.title}
              value={kpi.value}
              trend={kpi.trend}
              icon={getKpiIcon(kpi.title)}
              color={kpi.color}
              spacing="standard"
            />
          </Grid>
        ))}
      </Grid>

      {/* Live Agent Status Section */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <SectionContainer
            title="Live Agent Status"
            subtitle="Real-time monitoring of agent performance and health"
            spacing="standard"
          >
            <Grid container spacing={2}>
              {/* Active Conversations */}
              {hasPermission('view_active_conversations') && (
                <Grid size={{ xs: 12, md: 4 }}>
                  <Card variant="outlined" sx={{ height: '100%' }}>
                    <CardContent sx={{ textAlign: 'center', py: 3 }}>
                      <Typography variant="h3" component="div" sx={{ fontWeight: 'bold', mb: 1 }}>
                        {agentStatusData.reduce((sum, agent) => sum + agent.conversations, 0)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Active Conversations
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              )}

              {/* Agent Health Monitor */}
              {hasPermission('view_agent_health') && (
                <Grid size={{ xs: 12, md: 8 }}>
                  <DataTable
                    rows={agentStatusData}
                    columns={agentStatusColumns}
                    title="Agent Health Monitor"
                    height={300}
                    spacing="standard"
                    showToolbar={false}
                  />
                </Grid>
              )}

              {/* Escalation Queue */}
              {hasPermission('view_escalation_queue') && (
                <Grid size={{ xs: 12 }}>
                  <Box>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                      Escalation Queue
                    </Typography>
                    <List dense>
                      {escalationQueueData.slice(0, 5).map((item) => (
                        <ListItem key={item.id} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
                          <ListItemText
                            primary={
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                  {item.conversationId}
                                </Typography>
                                <Chip
                                  label={item.priority}
                                  size="small"
                                  color={getPriorityColor(item.priority) as any}
                                  sx={{ fontSize: '0.625rem' }}
                                />
                              </Box>
                            }
                            secondary={
                              <React.Fragment>
                                <Typography variant="body2" color="text.primary" component="span" sx={{ display: 'block' }}>
                                  {item.reason} - {item.agentName}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" component="span" sx={{ display: 'block' }}>
                                  {item.timestamp} • Assigned to: {item.assignedTo}
                                </Typography>
                              </React.Fragment>
                            }
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                </Grid>
              )}
            </Grid>
          </SectionContainer>
        </Grid>

        {/* Total Interactions Chart Section */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <SectionContainer
            title="Interaction Volume"
            subtitle="Daily interaction trends and patterns"
            spacing="standard"
          >
            <LineChart
              data={interactionVolumeData}
              xAxis={lineChartXAxis}
              series={lineChartSeries}
              title="Interaction Volume Trends"
              height={400}
              spacing="standard"
            />
          </SectionContainer>
        </Grid>
      </Grid>
    </Box>
  );
};

export default OverviewDashboard; 