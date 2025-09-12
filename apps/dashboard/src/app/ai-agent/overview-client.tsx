// @ts-nocheck
"use client";
import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import Stack from '@mui/material/Stack';
import { BarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import AddIcon from '@mui/icons-material/Add';
import { useRouter } from 'next/navigation';

// Import UI components
import { StatCard, AgentCard } from '@repo/ui/dashboard/ai-agent';

// Inline types that match the server component data structure
interface OverviewStats {
  title: string;
  value: string;
  interval: string;
  trend: 'up' | 'down' | 'neutral';
  trendValue: string;
  data: number[];
  color: string;
}

interface RecentAgent {
  id: string;
  name: string;
  description: string;
  status: string;
  type: string;
  website: string;
  conversations: number;
  satisfaction: number;
  lastActive: string;
  tags: string[];
}

interface QuickAction {
  title: string;
  description: string;
  icon: string;
  action: string;
}

interface RecentActivity {
  id: string;
  type: 'agent_created' | 'conversation_started' | 'knowledge_updated' | 'integration_connected';
  title: string;
  description: string;
  timestamp: string;
  user: string;
}

interface AgentTypeDistribution {
  id: number;
  value: number;
  label: string;
  color: string;
}

interface ConversationTrend {
  day: string;
  conversations: number;
}

interface PerformanceSummary {
  responseRate: string;
  resolutionRate: string;
  escalationRate: string;
  avgSessionTime: string;
}

interface OverviewClientProps {
  overviewStats: OverviewStats[];
  recentAgents: RecentAgent[];
  quickActions: QuickAction[];
  recentActivity: RecentActivity[];
  agentTypeDistribution: AgentTypeDistribution[];
  conversationTrends: ConversationTrend[];
  performanceSummary: PerformanceSummary;
}

export default function OverviewClient({
  overviewStats,
  recentAgents,
  quickActions,
  recentActivity,
  agentTypeDistribution,
  conversationTrends,
  performanceSummary
}: OverviewClientProps) {
  const router = useRouter();

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'create-agent':
        router.push('/ai-agent/create-agent');
        break;
      case 'agents':
        router.push('/ai-agent/agents');
        break;
      case 'preview':
        router.push('/ai-agent/preview');
        break;
      case 'settings':
        router.push('/ai-agent/settings');
        break;
      default:
        router.push(`/ai-agent/${action}`);
    }
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden' }}>
      {/* Stats Cards */}
      <Typography component="h2" variant="h6" sx={{ mb: 2 }}>
        Overview
      </Typography>
      <Grid container spacing={2} sx={{ mb: 4, width: '100%', overflowX: 'hidden' }}>
        {overviewStats.map((stat, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard {...stat} />
          </Grid>
        ))}
      </Grid>

      {/* Main Content Grid */}
      <Grid container spacing={3} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* Recent Agents */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Recent Agents
                </Typography>
                <Button
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={() => handleQuickAction('create-agent')}
                >
                  Create Agent
                </Button>
              </Box>
              <Grid container spacing={2}>
                {recentAgents.map((agent) => (
                  <Grid key={agent.id} size={{ xs: 12, sm: 6 }}>
                    <AgentCard
                      id={agent.id}
                      name={agent.name}
                      description={agent.description}
                      status={agent.status as any}
                      type={agent.type as any}
                      website={agent.website}
                      conversations={agent.conversations}
                      satisfaction={agent.satisfaction}
                      lastActive={agent.lastActive}
                      tags={agent.tags}
                      onEdit={(id) => handleQuickAction('agents')}
                      onPreview={(id) => handleQuickAction('preview')}
                      onSettings={(id) => handleQuickAction('settings')}
                    />
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Sidebar */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={3}>
            {/* Quick Actions */}
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Quick Actions
                </Typography>
                <List dense>
                  {quickActions.map((action, index) => (
                    <React.Fragment key={action.title}>
                      <ListItem
                        component="button"
                        onClick={() => handleQuickAction(action.action)}
                        sx={{ borderRadius: 1, mb: 0.5, width: '100%', textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer' }}
                      >
                        <ListItemIcon>
                          <Avatar sx={{ width: 32, height: 32, fontSize: '1rem' }}>
                            {action.icon}
                          </Avatar>
                        </ListItemIcon>
                        <ListItemText
                          primary={action.title}
                          secondary={action.description}
                          primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                          secondaryTypographyProps={{ fontSize: '0.75rem' }}
                        />
                      </ListItem>
                      {index < quickActions.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Recent Activity
                </Typography>
                <List dense>
                  {recentActivity.map((activity, index) => (
                    <React.Fragment key={activity.id}>
                      <ListItem sx={{ px: 0 }}>
                        <ListItemIcon sx={{ minWidth: 40 }}>
                          <Avatar sx={{ width: 24, height: 24, fontSize: '0.75rem' }}>
                            {activity.type === 'agent_created' && '🤖'}
                            {activity.type === 'conversation_started' && '💬'}
                            {activity.type === 'knowledge_updated' && '📄'}
                            {activity.type === 'integration_connected' && '🔗'}
                          </Avatar>
                        </ListItemIcon>
                        <ListItemText
                          primary={activity.title}
                          secondaryTypographyProps={{ 
                            fontSize: '0.75rem',
                            component: 'div'
                          }}
                          secondary={
                            <Box>
                              <Typography variant="caption" color="text.secondary" component="div">
                                {activity.description}
                              </Typography>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                                <Typography variant="caption" color="text.secondary" component="div">
                                  {activity.timestamp}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" component="div">
                                  • {activity.user}
                                </Typography>
                              </Box>
                            </Box>
                          }
                          primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                        />
                      </ListItem>
                      {index < recentActivity.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              </CardContent>
            </Card>

            {/* Agent Type Distribution */}
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Agent Types
                </Typography>
                <Box sx={{ height: 200 }}>
                  <PieChart
                    series={[
                      {
                        data: agentTypeDistribution as any,
                        highlightScope: { highlighted: 'item' } as any,
                      },
                    ]}
                    height={200}
                  />
                </Box>
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>

      {/* Charts Section */}
      <Typography component="h2" variant="h6" sx={{ mb: 2, mt: 4 }}>
        Analytics
      </Typography>
      <Grid container spacing={3} sx={{ width: '100%', overflowX: 'hidden' }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Weekly Conversations
              </Typography>
              <Box sx={{ height: 300 }}>
                <BarChart
                  dataset={conversationTrends as any}
                  xAxis={[{ scaleType: 'band', dataKey: 'day' }]}
                  series={[{ dataKey: 'conversations', color: '#1976d2' }]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Performance Summary
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Response Rate
                  </Typography>
                  <Chip label={performanceSummary.responseRate} color="success" size="small" />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Resolution Rate
                  </Typography>
                  <Chip label={performanceSummary.resolutionRate} color="primary" size="small" />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Escalation Rate
                  </Typography>
                  <Chip label={performanceSummary.escalationRate} color="warning" size="small" />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Avg. Session Time
                  </Typography>
                  <Chip label={performanceSummary.avgSessionTime} color="info" size="small" />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
