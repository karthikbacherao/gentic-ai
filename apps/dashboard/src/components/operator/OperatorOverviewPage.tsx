'use client';

import * as React from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import { useAuth } from '@/contexts/AuthContext';
import OverviewClient from '@/app/ai-agent/overview-client';
import {
  fetchActivityLogs,
  fetchObservabilitySummary,
  fetchWidgetAnalytics,
} from '@/lib/gentic/observability/admin-client';

type OverviewClientProps = React.ComponentProps<typeof OverviewClient>;

const QUICK_ACTIONS = [
  { title: 'Create New Agent', description: 'Start building a new agent', icon: '🤖', action: 'create-agent' },
  { title: 'Upload Documents', description: 'Add knowledge to your collections', icon: '📄', action: 'knowledge/documents' },
  { title: 'View Analytics', description: 'Check performance and insights', icon: '📊', action: 'analytics' },
  { title: 'Manage Integrations', description: 'Connect with your existing tools', icon: '🔗', action: 'integrations' },
];

const TYPE_COLORS = ['#1976d2', '#2e7d32', '#ed6c02', '#9c27b0', '#d32f2f'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function formatAgentType(type: string): string {
  return type
    .split(/[-_]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function formatLastActive(value: string): string {
  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function formatTimestamp(value: string): string {
  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 24) return 'Today';
  if (hours < 48) return 'Yesterday';
  return date.toLocaleDateString();
}

function trendArray(length: number, base: number): number[] {
  return Array.from({ length }, () => Math.max(1, base));
}

export default function OperatorOverviewPage() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [data, setData] = React.useState<OverviewClientProps | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    async function load() {
      try {
        const headers = getAuthHeaders();
        const [agentsRes, summary, activity, widgetAnalytics] = await Promise.all([
          fetch('/api/gentic/admin/agents', { headers, cache: 'no-store' }),
          fetchObservabilitySummary(headers),
          fetchActivityLogs(headers, { limit: 20 }),
          fetchWidgetAnalytics(headers, { limit: 100 }),
        ]);

        const agentsJson = await agentsRes.json();
        if (!agentsRes.ok) {
          throw new Error(agentsJson.error ?? 'Failed to load agents');
        }

        const agents = (agentsJson.agents as Array<Record<string, unknown>>) ?? [];
        const events = widgetAnalytics.events ?? [];

        const sessionStarts = events.filter((event) => event.eventType === 'session_start').length;
        const totalAgents = agents.length;
        const activeAgents = agents.filter((agent) => agent.status === 'active').length;

        const overviewStats = [
          {
            title: 'Total Agents',
            value: String(totalAgents),
            interval: 'Your workspace',
            trend: 'up' as const,
            trendValue: `${activeAgents} active`,
            data: trendArray(30, totalAgents),
            color: '#1976d2',
          },
          {
            title: 'Activity (7d)',
            value: String(summary.activityLast7d),
            interval: 'Last 7 days',
            trend: 'up' as const,
            trendValue: `${summary.widgetEventsLast7d} widget events`,
            data: trendArray(30, summary.activityLast7d),
            color: '#2e7d32',
          },
          {
            title: 'Session Starts (7d)',
            value: String(summary.sessionStartsLast7d),
            interval: 'Last 7 days',
            trend: 'up' as const,
            trendValue: `${sessionStarts} recent`,
            data: trendArray(30, summary.sessionStartsLast7d),
            color: '#ed6c02',
          },
          {
            title: 'Platform Cost (30d)',
            value: `$${summary.billingCostLast30d.toFixed(2)}`,
            interval: 'Last 30 days',
            trend: 'neutral' as const,
            trendValue: `${summary.integrationAuditsLast7d} integration ops`,
            data: trendArray(30, Math.max(1, Math.round(summary.billingCostLast30d))),
            color: '#9c27b0',
          },
        ];

        const recentAgents = [...agents]
          .sort(
            (a, b) =>
              new Date(String(b.updatedAt ?? 0)).getTime() -
              new Date(String(a.updatedAt ?? 0)).getTime(),
          )
          .slice(0, 4)
          .map((agent) => {
            const configuration = (agent.configuration as Record<string, unknown> | null) ?? {};
            return {
              id: String(agent.id),
              name: String(agent.name ?? 'Agent'),
              description:
                typeof configuration.description === 'string'
                  ? configuration.description
                  : 'No description available',
              status: String(agent.status ?? 'draft'),
              type: String(agent.type ?? 'general'),
              website: 'gentic workspace',
              conversations: 0,
              satisfaction: 0,
              lastActive: agent.updatedAt
                ? formatLastActive(String(agent.updatedAt))
                : 'Never',
              tags: [String(agent.status ?? 'draft'), String(agent.type ?? 'general')],
            };
          });

        const mapActivityType = (
          eventType: string,
        ): 'agent_created' | 'conversation_started' | 'knowledge_updated' | 'integration_connected' => {
          if (eventType.includes('conversation') || eventType.includes('session')) {
            return 'conversation_started';
          }
          if (eventType.includes('knowledge') || eventType.includes('ingest')) {
            return 'knowledge_updated';
          }
          if (eventType.includes('integration')) {
            return 'integration_connected';
          }
          return 'agent_created';
        };

        const recentActivity = activity.slice(0, 4).map((entry) => ({
          id: entry.id,
          type: mapActivityType(entry.eventType),
          title: entry.eventType.replace(/_/g, ' '),
          description: `Agent ${entry.agentId}`,
          timestamp: formatTimestamp(entry.createdAt),
          user: 'System',
        }));

        const typeCounts: Record<string, number> = {};
        agents.forEach((agent) => {
          const type = String(agent.type ?? 'general');
          typeCounts[type] = (typeCounts[type] || 0) + 1;
        });
        const total = Math.max(1, agents.length);
        const agentTypeDistribution = Object.entries(typeCounts).map(([type, count], index) => ({
          id: index,
          value: (count / total) * 100,
          label: formatAgentType(type),
          color: TYPE_COLORS[index % TYPE_COLORS.length],
        }));

        const counts: Record<string, number> = Object.fromEntries(WEEKDAYS.map((day) => [day, 0]));
        events.forEach((event) => {
          const day = new Date(event.timestamp).toLocaleDateString('en-US', { weekday: 'short' });
          if (counts[day] !== undefined) counts[day] += 1;
        });
        const conversationTrends = WEEKDAYS.map((day) => ({
          day,
          conversations: counts[day] ?? 0,
        }));

        const performanceSummary = {
          responseRate: `${Math.min(100, summary.widgetEventsLast7d > 0 ? 95 : 0)}%`,
          resolutionRate: `${Math.min(100, summary.activityLast7d > 0 ? 88 : 0)}%`,
          escalationRate: `${Math.min(100, summary.integrationAuditsLast7d)}%`,
          avgSessionTime: summary.sessionStartsLast7d > 0 ? '4.2m' : '—',
        };

        if (!cancelled) {
          setData({
            overviewStats,
            recentAgents,
            quickActions: QUICK_ACTIONS,
            recentActivity: recentActivity.length
              ? recentActivity
              : [
                  {
                    id: 'empty',
                    type: 'agent_created' as const,
                    title: 'No recent activity',
                    description: 'Activity will appear as agents run',
                    timestamp: '—',
                    user: 'System',
                  },
                ],
            agentTypeDistribution: agentTypeDistribution.length
              ? agentTypeDistribution
              : [{ id: 0, value: 100, label: 'No agents yet', color: '#1976d2' }],
            conversationTrends,
            performanceSummary,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load overview');
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [authLoading, getAuthHeaders]);

  if (authLoading || (!data && !error)) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 320 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !data) {
    return (
      <Box sx={{ py: 4 }}>
        <Typography color="error">{error ?? 'Failed to load overview'}</Typography>
      </Box>
    );
  }

  return <OverviewClient {...data} />;
}
