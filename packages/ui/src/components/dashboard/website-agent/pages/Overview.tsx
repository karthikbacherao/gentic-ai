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
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import ChatIcon from '@mui/icons-material/Chat';
import StorageIcon from '@mui/icons-material/Storage';
import WorkflowIcon from '@mui/icons-material/AccountTree';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import IntegrationIcon from '@mui/icons-material/IntegrationInstructions';

import StatCard from '../components/StatCard';
import AgentCard from '../components/AgentCard';
import { overviewStats, recentAgents, quickActions, recentActivity } from './demo-data/overviewData';
import { useRouter } from 'next/navigation';

export default function Overview() {
  const router = useRouter();

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'create-agent':
        router.push('/website-agent/create-agent');
        break;
      case 'agents':
        router.push('/website-agent/agents');
        break;
      case 'preview':
        router.push('/website-agent/preview');
        break;
      case 'settings':
        router.push('/website-agent/settings');
        break;
      default:
        router.push(`/website-agent/${action}`);
    }
  };

  const conversationData = [
    { day: 'Mon', conversations: 120 },
    { day: 'Tue', conversations: 150 },
    { day: 'Wed', conversations: 180 },
    { day: 'Thu', conversations: 200 },
    { day: 'Fri', conversations: 220 },
    { day: 'Sat', conversations: 180 },
    { day: 'Sun', conversations: 160 },
  ];

  const agentTypeData = [
    { id: 0, value: 45, label: 'Customer Support', color: '#1976d2' },
    { id: 1, value: 30, label: 'Lead Generation', color: '#2e7d32' },
    { id: 2, value: 15, label: 'Sales Agent', color: '#ed6c02' },
    { id: 3, value: 10, label: 'HR Assistant', color: '#9c27b0' },
  ];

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
                      {...agent}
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
                        data: agentTypeData,
                        highlightScope: { faded: 'global', highlighted: 'item' },
                        faded: { innerRadius: 30, additionalRadius: -30, color: 'gray' },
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
                  dataset={conversationData}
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
                  <Chip label="98.5%" color="success" size="small" />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Resolution Rate
                  </Typography>
                  <Chip label="87.2%" color="primary" size="small" />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Escalation Rate
                  </Typography>
                  <Chip label="12.8%" color="warning" size="small" />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Avg. Session Time
                  </Typography>
                  <Chip label="4.2 min" color="info" size="small" />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
} 