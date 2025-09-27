// @ts-nocheck
'use client';

import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Typography,
  Tabs,
  Tab,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  LinearProgress,
  Tooltip,
} from '@mui/material';
import {
  Star,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  Warning,
  EmojiEvents,
  Psychology,
  Assessment,
} from '@mui/icons-material';
import {
  DashboardHeader,
  KPICard,
  BarChart,
  DataTable,
  UserAvatar,
  SectionContainer,
} from '../components/common';
import { useUser } from '../context/UserContext';
import {
  AgentScorecard,
  CoachingOpportunity,
  LeaderboardEntry,
  AchievementBadge,
  fetchAgentScorecards,
  fetchLeaderboards,
  fetchAchievementBadges,
} from './demo-data/coachingData';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`coaching-tabpanel-${index}`}
      aria-labelledby={`coaching-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

const Coaching: React.FC = () => {
  const { userRole, hasPermission } = useUser();
  const [tabValue, setTabValue] = useState(0);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('');
  const [agentScorecards, setAgentScorecards] = useState<AgentScorecard[]>([]);
  const [leaderboards, setLeaderboards] = useState<any>({});
  const [achievementBadges, setAchievementBadges] = useState<AchievementBadge[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState<Date | null>(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));
  const [endDate, setEndDate] = useState<Date | null>(new Date());

  useEffect(() => {
    const loadData = async () => {
      try {
        const [scorecards, leaderboardData, badges] = await Promise.all([
          fetchAgentScorecards(),
          fetchLeaderboards(),
          fetchAchievementBadges(),
        ]);

        setAgentScorecards(scorecards);
        setLeaderboards(leaderboardData);
        setAchievementBadges(badges);
        
        // Set first agent as default selection
        if (scorecards.length > 0) {
          setSelectedAgentId(scorecards[0].id);
        }
      } catch (error) {
        console.error('Error loading coaching data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const selectedAgent = agentScorecards.find(agent => agent.id === selectedAgentId);

  // Coaching opportunities table columns
  const coachingColumns = [
    {
      field: 'date',
      headerName: 'Date',
      width: 120,
      valueFormatter: (params: any) => new Date(params.value).toLocaleDateString(),
    },
    {
      field: 'customerId',
      headerName: 'Customer ID',
      width: 150,
    },
    {
      field: 'interactionSnippet',
      headerName: 'Interaction Snippet',
      width: 300,
      flex: 1,
      renderCell: (params: any) => (
        <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
          {params.value.substring(0, 80)}...
        </Typography>
      ),
    },
    {
      field: 'reason',
      headerName: 'Reason for Flag',
      width: 200,
    },
    {
      field: 'severity',
      headerName: 'Severity',
      width: 120,
      renderCell: (params: any) => (
        <Chip
          label={params.value}
          size="small"
          color={
            params.value === 'high' ? 'error' :
            params.value === 'medium' ? 'warning' : 'success'
          }
        />
      ),
    },
    {
      field: 'resolved',
      headerName: 'Status',
      width: 120,
      renderCell: (params: any) => (
        <Chip
          label={params.value ? 'Resolved' : 'Open'}
          size="small"
          color={params.value ? 'success' : 'default'}
          icon={params.value ? <CheckCircle /> : <Warning />}
        />
      ),
    },
  ];

  // Performance trends chart data
  const performanceTrendData = selectedAgent ? [
    { week: 'Week 1', csat: selectedAgent.trends.csatTrend[0], fcr: selectedAgent.trends.fcrTrend[0] },
    { week: 'Week 2', csat: selectedAgent.trends.csatTrend[1], fcr: selectedAgent.trends.fcrTrend[1] },
    { week: 'Week 3', csat: selectedAgent.trends.csatTrend[2], fcr: selectedAgent.trends.fcrTrend[2] },
    { week: 'Week 4', csat: selectedAgent.trends.csatTrend[3], fcr: selectedAgent.trends.fcrTrend[3] },
    { week: 'Week 5', csat: selectedAgent.trends.csatTrend[4], fcr: selectedAgent.trends.fcrTrend[4] },
    { week: 'Week 6', csat: selectedAgent.trends.csatTrend[5], fcr: selectedAgent.trends.fcrTrend[5] },
    { week: 'Week 7', csat: selectedAgent.trends.csatTrend[6], fcr: selectedAgent.trends.fcrTrend[6] },
  ] : [];

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 1400, mx: 'auto' }}>
      <DashboardHeader
        title="Performance & Coaching"
        description="Analyze agent performance and track gamification progress"
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
      />

      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tabValue} onChange={handleTabChange} aria-label="coaching tabs">
          <Tab label="Agent Scorecards" icon={<Assessment />} iconPosition="start" />
          <Tab label="Gamification & Engagement" icon={<EmojiEvents />} iconPosition="start" />
        </Tabs>
      </Box>

      {/* Tab 1: Agent Scorecards */}
      <TabPanel value={tabValue} index={0}>
        {hasPermission('view_agent_scorecards') ? (
          <Box>
            {/* Agent Selection */}
            <Box sx={{ mb: 3 }}>
              <FormControl sx={{ minWidth: 200 }}>
                <InputLabel>Select Agent</InputLabel>
                <Select
                  value={selectedAgentId}
                  label="Select Agent"
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                >
                  {agentScorecards.map((agent) => (
                    <MenuItem key={agent.id} value={agent.id}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <UserAvatar name={agent.name} image={agent.avatar} size="small" />
                        {agent.name}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            {selectedAgent && (
              <>
                {/* AI-Driven Performance Analysis */}
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                      title="CSAT Score"
                      value={selectedAgent.performance.csatScore.toFixed(1)}
                      trend={selectedAgent.performance.csatScore > 4.5 ? "+0.3" : "-0.2"}
                      trendDirection={selectedAgent.performance.csatScore > 4.5 ? "up" : "down"}
                      color={selectedAgent.performance.csatScore > 4.5 ? "success" : "warning"}
                      icon={<Star />}
                      spacing="standard"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                      title="FCR Rate"
                      value={`${selectedAgent.performance.fcrRate}%`}
                      trend={selectedAgent.performance.fcrRate > 85 ? "+2.1%" : "-1.5%"}
                      trendDirection={selectedAgent.performance.fcrRate > 85 ? "up" : "down"}
                      color={selectedAgent.performance.fcrRate > 85 ? "success" : "warning"}
                      icon={<TrendingUp />}
                      spacing="standard"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                      title="Compliance Score"
                      value={`${selectedAgent.performance.complianceScore}%`}
                      trend={selectedAgent.performance.complianceScore > 95 ? "+1.2%" : "-0.8%"}
                      trendDirection={selectedAgent.performance.complianceScore > 95 ? "up" : "down"}
                      color={selectedAgent.performance.complianceScore > 95 ? "success" : "warning"}
                      icon={<CheckCircle />}
                      spacing="standard"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                      title="Avg Handle Time"
                      value={formatDuration(selectedAgent.performance.aht)}
                      trend={selectedAgent.performance.aht < 240 ? "-12s" : "+8s"}
                      trendDirection={selectedAgent.performance.aht < 240 ? "down" : "up"}
                      color={selectedAgent.performance.aht < 240 ? "success" : "warning"}
                      icon={<TrendingDown />}
                      spacing="standard"
                    />
                  </Grid>
                </Grid>

                {/* Performance Trends Chart */}
                <SectionContainer
                  title="Performance Trends"
                  subtitle="Weekly CSAT and FCR trends for the selected agent"
                  spacing="standard"
                  sx={{ mb: 3 }}
                >
                  <BarChart
                    data={performanceTrendData}
                    xAxis={[{ dataKey: 'week', scaleType: 'band' }]}
                    series={[
                      { dataKey: 'csat', label: 'CSAT Score', color: '#4caf50' },
                      { dataKey: 'fcr', label: 'FCR Rate (%)', color: '#2196f3' },
                    ]}
                    title=""
                    height={300}
                    spacing="standard"
                  />
                </SectionContainer>

                {/* Coaching Opportunity Finder */}
                <SectionContainer
                  title="Coaching Opportunities"
                  subtitle="AI-flagged interactions requiring coaching attention"
                  spacing="standard"
                >
                  <DataTable
                    rows={selectedAgent.coachingOpportunities}
                    columns={coachingColumns}
                    loading={loading}
                    pageSize={5}
                    pageSizeOptions={[5, 10]}
                    spacing="standard"
                  />
                </SectionContainer>
              </>
            )}
          </Box>
        ) : (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="h6" color="text.secondary">
              Agent scorecards are only visible to Supervisors and Virtual Agent Managers.
            </Typography>
          </Box>
        )}
      </TabPanel>

      {/* Tab 2: Gamification & Engagement */}
      <TabPanel value={tabValue} index={1}>
        <Grid container spacing={3}>
          {/* Leaderboards */}
          <Grid item xs={12} md={6}>
            <SectionContainer
              title="Leaderboards"
              subtitle="Top performing agents across key metrics"
              spacing="standard"
            >
              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Star color="primary" />
                  Highest CSAT
                </Typography>
                <List dense>
                  {leaderboards.csat?.slice(0, 5).map((entry: LeaderboardEntry, index: number) => (
                    <ListItem key={entry.id} sx={{ px: 0 }}>
                      <ListItemAvatar>
                        <Avatar sx={{ 
                          bgcolor: index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : 'grey.300',
                          color: index < 3 ? 'white' : 'text.primary',
                          fontWeight: 'bold'
                        }}>
                          {index + 1}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <UserAvatar name={entry.name} image={entry.avatar} size="small" />
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {entry.name}
                            </Typography>
                          </Box>
                        }
                        secondary={`CSAT: ${entry.score}`}
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>

              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <TrendingUp color="primary" />
                  Best FCR
                </Typography>
                <List dense>
                  {leaderboards.fcr?.slice(0, 5).map((entry: LeaderboardEntry, index: number) => (
                    <ListItem key={entry.id} sx={{ px: 0 }}>
                      <ListItemAvatar>
                        <Avatar sx={{ 
                          bgcolor: index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : 'grey.300',
                          color: index < 3 ? 'white' : 'text.primary',
                          fontWeight: 'bold'
                        }}>
                          {index + 1}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <UserAvatar name={entry.name} image={entry.avatar} size="small" />
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {entry.name}
                            </Typography>
                          </Box>
                        }
                        secondary={`FCR: ${entry.score}%`}
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>
            </SectionContainer>
          </Grid>

          {/* Achievement Badges */}
          <Grid item xs={12} md={6}>
            <SectionContainer
              title="Achievement Badges"
              subtitle="Track your progress and earned achievements"
              spacing="standard"
            >
              <Grid container spacing={2}>
                {achievementBadges.map((badge) => (
                  <Grid item xs={6} sm={4} key={badge.id}>
                    <Tooltip title={`${badge.description} (${badge.criteria})`}>
                      <Paper
                        sx={{
                          p: 2,
                          textAlign: 'center',
                          cursor: 'pointer',
                          opacity: badge.earned ? 1 : 0.6,
                          filter: badge.earned ? 'none' : 'grayscale(100%)',
                          transition: 'all 0.3s ease',
                          '&:hover': {
                            transform: 'scale(1.05)',
                            opacity: 1,
                          },
                        }}
                      >
                        <Typography variant="h3" sx={{ mb: 1 }}>
                          {badge.icon}
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 500, mb: 0.5 }}>
                          {badge.name}
                        </Typography>
                        {badge.earned ? (
                          <Chip
                            label="Earned"
                            size="small"
                            color="success"
                            icon={<CheckCircle />}
                          />
                        ) : badge.progress !== undefined ? (
                          <Box sx={{ mt: 1 }}>
                            <Typography variant="caption" color="text.secondary">
                              {badge.progress}/{badge.maxProgress}
                            </Typography>
                            <LinearProgress
                              variant="determinate"
                              value={(badge.progress / (badge.maxProgress || 1)) * 100}
                              sx={{ mt: 0.5 }}
                            />
                          </Box>
                        ) : (
                          <Typography variant="caption" color="text.secondary">
                            {badge.criteria}
                          </Typography>
                        )}
                      </Paper>
                    </Tooltip>
                  </Grid>
                ))}
              </Grid>
            </SectionContainer>
          </Grid>
        </Grid>
      </TabPanel>
    </Box>
  );
};

export default Coaching; 