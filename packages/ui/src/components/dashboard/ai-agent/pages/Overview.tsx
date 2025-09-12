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
import Skeleton from '@mui/material/Skeleton';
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
import { useRouter } from 'next/navigation';

// Loading skeleton for stats cards
function StatCardSkeleton() {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 3 }}>
        <Skeleton variant="text" width="60%" height={20} sx={{ mb: 2 }} />
        <Skeleton variant="text" width="40%" height={40} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="80%" height={16} sx={{ mb: 2 }} />
        <Skeleton variant="rectangular" width="100%" height={60} />
      </CardContent>
    </Card>
  );
}

// Loading skeleton for agent cards
function AgentCardSkeleton() {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Skeleton variant="circular" width={48} height={48} />
            <Box>
              <Skeleton variant="text" width={120} height={24} sx={{ mb: 0.5 }} />
              <Skeleton variant="rectangular" width={80} height={20} />
            </Box>
          </Box>
          <Skeleton variant="circular" width={24} height={24} />
        </Box>
        <Skeleton variant="text" width="100%" height={16} sx={{ mb: 2 }} />
        <Skeleton variant="text" width="100%" height={16} sx={{ mb: 2 }} />
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <Skeleton variant="rectangular" width={60} height={24} />
          <Skeleton variant="text" width={80} height={16} />
        </Box>
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <Skeleton variant="rectangular" width={50} height={20} />
          <Skeleton variant="rectangular" width={60} height={20} />
        </Box>
      </CardContent>
    </Card>
  );
}

// Loading skeleton for activity items
function ActivityItemSkeleton() {
  return (
    <ListItem sx={{ px: 0 }}>
      <ListItemIcon sx={{ minWidth: 40 }}>
        <Skeleton variant="circular" width={24} height={24} />
      </ListItemIcon>
      <ListItemText
        primary={<Skeleton variant="text" width="80%" height={16} />}
        secondaryTypographyProps={{ component: 'div' }}
        secondary={
          <div>
            <Skeleton variant="text" width="90%" height={12} sx={{ mb: 0.5 }} />
            <div style={{ display: 'flex', gap: 4 }}>
              <Skeleton variant="text" width={60} height={12} />
              <Skeleton variant="text" width={40} height={12} />
            </div>
          </div>
        }
      />
    </ListItem>
  );
}

// Loading skeleton for charts
function ChartSkeleton({ height }: { height: number }) {
  return (
    <Card>
      <CardContent>
        <Skeleton variant="text" width="40%" height={24} sx={{ mb: 2 }} />
        <Skeleton variant="rectangular" width="100%" height={height} />
      </CardContent>
    </Card>
  );
}

// New: client-side state
const initialStats = [
  { title: 'Total Agents', value: '0', interval: 'Last 30 days', trend: 'up' as const, trendValue: '+0%', data: Array.from({ length: 30 }, () => 0), color: '#1976d2' },
  { title: 'Active Conversations', value: '0', interval: 'Last 30 days', trend: 'up' as const, trendValue: '+0%', data: Array.from({ length: 30 }, () => 0), color: '#2e7d32' },
  { title: 'Avg. Response Time', value: '0.0s', interval: 'Last 30 days', trend: 'down' as const, trendValue: '0%', data: Array.from({ length: 30 }, () => 0), color: '#ed6c02' },
  { title: 'Customer Satisfaction', value: '0.0%', interval: 'Last 30 days', trend: 'up' as const, trendValue: '+0%', data: Array.from({ length: 30 }, () => 0), color: '#9c27b0' },
];

export default function Overview() {
  const router = useRouter();
  const [isLoading, setIsLoading] = React.useState(true);
  const [stats, setStats] = React.useState(initialStats);
  const [agents, setAgents] = React.useState<any[]>([]);
  const [recentAgents, setRecentAgents] = React.useState<any[]>([]);
  const [quickActions, setQuickActions] = React.useState([
    { title: 'Create New Agent', description: 'Start building a new website agent', icon: '🤖', action: 'create-agent' },
    { title: 'Upload Documents', description: 'Add knowledge sources to your agents', icon: '📄', action: 'upload-documents' },
    { title: 'View Analytics', description: 'Check performance and insights', icon: '📊', action: 'analytics' },
    { title: 'Manage Integrations', description: 'Connect with your existing tools', icon: '🔗', action: 'integrations' },
  ]);
  const [recentActivity, setRecentActivity] = React.useState<any[]>([]);
  const [conversationData, setConversationData] = React.useState<{ day: string; conversations: number }[]>([
    { day: 'Mon', conversations: 0 },
    { day: 'Tue', conversations: 0 },
    { day: 'Wed', conversations: 0 },
    { day: 'Thu', conversations: 0 },
    { day: 'Fri', conversations: 0 },
    { day: 'Sat', conversations: 0 },
    { day: 'Sun', conversations: 0 },
  ]);
  const [agentTypeData, setAgentTypeData] = React.useState<{ id: number; value: number; label: string; color: string }[]>([
    { id: 0, value: 0, label: 'Customer Support', color: '#1976d2' },
    { id: 1, value: 0, label: 'Lead Generation', color: '#2e7d32' },
    { id: 2, value: 0, label: 'Sales Agent', color: '#ed6c02' },
    { id: 3, value: 0, label: 'HR Assistant', color: '#9c27b0' },
  ]);

  React.useEffect(() => {
    let isMounted = true;

    const fetchList = async (table: string, options?: any) => {
      const res = await fetch('/api/db/ops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'list', table, ...(options || {}) }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || 'Failed to fetch');
      return json.data || [];
    };

    const compute = async () => {
      try {
        setIsLoading(true);
        const [allAgents, conversations, knowledgeSources, analytics] = await Promise.all([
          fetchList('wa-agents'),
          fetchList('wa-conversations', { orderBy: { createdAt: 'desc' }, take: 100 }),
          fetchList('wa-knowledge-sources'),
          fetchList('wa-analytics'),
        ]);

        if (!isMounted) return;

        setAgents(allAgents);

        // Stats
        const totalAgents = allAgents.length;
        const totalConversations = conversations.length;
        const avgResponse = (analytics.find((a: any) => a.metricName === 'avg_response_time')?.metricValue ?? 2.3) as number;
        const satisfaction = (analytics.find((a: any) => a.metricName === 'customer_satisfaction')?.metricValue ?? 94.2) as number;

        const trendArray = (len: number, base: number) => Array.from({ length: len }, () => base);

        setStats([
          { ...initialStats[0], value: String(totalAgents), data: trendArray(30, Math.max(1, totalAgents)) },
          { ...initialStats[1], value: totalConversations.toLocaleString(), data: trendArray(30, Math.max(1, totalConversations)) },
          { ...initialStats[2], value: `${avgResponse.toFixed(1)}s`, data: trendArray(30, Math.max(1, Number(avgResponse.toFixed(1)))) },
          { ...initialStats[3], value: `${satisfaction.toFixed(1)}%`, data: trendArray(30, Math.max(1, Number(satisfaction.toFixed(1)))) },
        ]);

        // Recent Agents
        const recents = [...allAgents]
          .sort((a: any, b: any) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
          .slice(0, 4)
          .map((agent: any) => ({
            id: agent.id,
            name: agent.name,
            description: agent.description || 'No description available',
            status: agent.status,
            type: agent.type,
            website: 'gentic.com',
            conversations: agent.performanceMetrics?.totalConversations || 0,
            satisfaction: agent.performanceMetrics?.satisfactionScore || 0,
            lastActive: agent.performanceMetrics?.lastActive ? formatLastActive(agent.performanceMetrics.lastActive) : 'Never',
            tags: getAgentTags(agent.type, agent.status),
          }));
        setRecentAgents(recents);

        // Recent Activity (combine recent events)
        const activities: any[] = [];
        recents.forEach((agent) => {
          activities.push({
            id: `agent-${agent.id}`,
            type: 'agent_created',
            title: 'New agent created',
            description: `${agent.name} was created`,
            timestamp: 'Today',
            user: 'Demo User',
          });
        });
        (conversations.slice(0, 1) as any[]).forEach((conv) => {
          activities.push({
            id: `conv-${conv.id}`,
            type: 'conversation_started',
            title: 'High volume conversation',
            description: `Agent handled ${conv.metadata?.messageCount || 0}+ messages`,
            timestamp: formatTimestamp(conv.createdAt),
            user: 'System',
          });
        });
        activities.push({
          id: 'ks-1',
          type: 'knowledge_updated',
          title: 'Knowledge base updated',
          description: `${knowledgeSources[0]?.name || 'Demo Knowledge'} was updated`,
          timestamp: 'Yesterday',
          user: 'Demo User',
        });
        setRecentActivity(activities.slice(0, 4));

        // Agent type distribution
        const typeCounts: Record<string, number> = {};
        (allAgents as any[]).forEach((a) => {
          typeCounts[a.type] = (typeCounts[a.type] || 0) + 1;
        });
        const total = Math.max(1, allAgents.length);
        const colors = ['#1976d2', '#2e7d32', '#ed6c02', '#9c27b0', '#d32f2f'];
        const types = Object.entries(typeCounts).map(([type, count], idx) => ({
          id: idx,
          value: (count / total) * 100,
          label: formatAgentType(type),
          color: colors[idx % colors.length],
        }));
        setAgentTypeData(types.length ? types : [
          { id: 0, value: 45, label: 'Customer Support', color: '#1976d2' },
          { id: 1, value: 30, label: 'Lead Generation', color: '#2e7d32' },
          { id: 2, value: 15, label: 'Sales Agent', color: '#ed6c02' },
          { id: 3, value: 10, label: 'HR Assistant', color: '#9c27b0' },
        ]);

        // Conversation trends by weekday
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const counts: Record<string, number> = Object.fromEntries(days.map((d) => [d, 0]));
        (conversations as any[]).forEach((c) => {
          const d = new Date(c.createdAt).toLocaleDateString('en-US', { weekday: 'short' });
          if (counts[d] !== undefined) counts[d] += 1;
        });
        setConversationData(days.map((d) => ({ day: d, conversations: counts[d] || 0 })));
      } catch (e) {
        console.error('Overview data load failed', e);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    compute();
    return () => {
      isMounted = false;
    };
  }, []);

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
        {isLoading ? (
          // Show loading skeletons for stats cards
          Array.from({ length: 4 }).map((_, index) => (
            <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCardSkeleton />
            </Grid>
          ))
        ) : (
          // Show actual stats when loaded
          stats.map((stat, index) => (
            <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
              <StatCard {...stat} />
            </Grid>
          ))
        )}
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
                {isLoading ? (
                  // Show loading skeletons for agent cards
                  Array.from({ length: 4 }).map((_, index) => (
                    <Grid key={index} size={{ xs: 12, sm: 6 }}>
                      <AgentCardSkeleton />
                    </Grid>
                  ))
                ) : (
                  // Show actual agents when loaded
                  recentAgents.map((agent) => (
                    <Grid key={agent.id} size={{ xs: 12, sm: 6 }}>
                      <AgentCard
                        {...agent}
                        onEdit={(id) => handleQuickAction('agents')}
                        onPreview={(id) => handleQuickAction('preview')}
                        onSettings={(id) => handleQuickAction('settings')}
                      />
                    </Grid>
                  ))
                )}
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
                  {isLoading ? (
                    // Show loading skeletons for activity items
                    Array.from({ length: 4 }).map((_, index) => (
                      <React.Fragment key={index}>
                        <ActivityItemSkeleton />
                        {index < 3 && <Divider />}
                      </React.Fragment>
                    ))
                  ) : (
                    // Show actual activity when loaded
                    recentActivity.map((activity, index) => (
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
                              <div>
                                <Typography variant="caption" color="text.secondary" component="div">
                                  {activity.description}
                                </Typography>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                                  <Typography variant="caption" color="text.secondary" component="div">
                                    {activity.timestamp}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary" component="div">
                                    • {activity.user}
                                  </Typography>
                                </div>
                              </div>
                            }
                            primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                          />
                        </ListItem>
                        {index < recentActivity.length - 1 && <Divider />}
                      </React.Fragment>
                    ))
                  )}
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
                  {isLoading ? (
                    <Skeleton variant="rectangular" width="100%" height={200} />
                  ) : (
                    <PieChart
                      series={[
                        {
                          data: agentTypeData,
                          highlightScope: { fade: 'global', highlighted: 'item' },
                          fade: { innerRadius: 30, additionalRadius: -30, color: 'gray' },
                        },
                      ]}
                      height={200}
                    />
                  )}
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
          {isLoading ? (
            <ChartSkeleton height={300} />
          ) : (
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
          )}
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
                  {isLoading ? (
                    <Skeleton variant="rectangular" width={60} height={24} />
                  ) : (
                    <Chip label="98.5%" color="success" size="small" />
                  )}
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Resolution Rate
                  </Typography>
                  {isLoading ? (
                    <Skeleton variant="rectangular" width={60} height={24} />
                  ) : (
                    <Chip label="87.2%" color="primary" size="small" />
                  )}
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Escalation Rate
                  </Typography>
                  {isLoading ? (
                    <Skeleton variant="rectangular" width={60} height={24} />
                  ) : (
                    <Chip label="12.8%" color="warning" size="small" />
                  )}
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Avg. Session Time
                  </Typography>
                  {isLoading ? (
                    <Skeleton variant="rectangular" width={60} height={24} />
                  ) : (
                    <Chip label="4.2 min" color="info" size="small" />
                  )}
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

// Helpers
function formatAgentType(type: string): string {
  return type
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function getAgentTags(type: string, status: string): string[] {
  const tags: string[] = [];
  switch (type) {
    case 'customer-support':
      tags.push('24/7', 'FAQ', 'Troubleshooting');
      break;
    case 'lead-generation':
      tags.push('Lead Gen', 'CRM', 'Sales');
      break;
    case 'hr-assistant':
      tags.push('HR', 'Policies', 'Internal');
      break;
    case 'sales-agent':
      tags.push('Sales', 'Product', 'Pricing');
      break;
    default:
      tags.push('AI', 'Automation');
  }
  if (status === 'active') tags.push('Live');
  if (status === 'draft') tags.push('Draft');
  return tags;
}

function formatLastActive(lastActive: Date | string): string {
  if (!lastActive) return 'Never';
  const date = new Date(lastActive);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffMins < 60) return `${diffMins} minutes ago`;
  if (diffHours < 24) return `${diffHours} hours ago`;
  return `${diffDays} days ago`;
}

function formatTimestamp(timestamp: Date | string): string {
  if (!timestamp) return 'Unknown';
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffMins < 60) return `${diffMins} minutes ago`;
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays === 1) return '1 day ago';
  return `${diffDays} days ago`;
} 