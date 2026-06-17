'use client';

import * as React from 'react';
import {
  Analytics,
  ApiDocs,
  AuditLogs,
  BillingOverview,
  Compliance,
  ContactSupport,
  CustomReports,
  DataEncryption,
  HelpCenter as HelpCenterPage,
  LeadMetrics,
  PaymentHistory,
  PerformanceDashboard,
  PIIHandling,
  Preview,
  RoleBasedAccess,
  Security,
  SubscriptionPlans,
  Support,
  TrainingResources,
  UsageTracking,
} from '@repo/ui/dashboard/ai-agent';
import { Book, ContactSupport as ContactSupportIcon, HelpCenter, School } from '@mui/icons-material';
import PlaygroundLiveChat from '@/components/operator/PlaygroundLiveChat';
import OperatorShellLoading from '@/components/operator/OperatorShellLoading';
import {
  genticAnalyticsPage,
  genticBillingPage,
  genticPlaygroundPage,
  genticSecurityPage,
  genticSupportPage,
} from '@/cms/gentic-dashboard';
import {
  mapAuditEntriesToAuditEvents,
  mapObservabilityToAnalyticsData,
  mapWidgetSummaryToLeadStats,
} from '@/lib/gentic/adapters/shell-adapters';
import {
  useActivityOps,
  useAuditOps,
  useBillingOps,
  useObservabilitySummary,
  usePiiOps,
  useWidgetAnalyticsOps,
} from '@/lib/gentic/observability/use-observability-ops';
import { useAuth } from '@/contexts/AuthContext';
import { genticAdminFetch } from '@/lib/gentic/admin/knowledge-fetch';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

const BASE = {
  analytics: '/analytics',
  security: '/security',
  compliance: '/compliance',
  billing: '/billing',
  support: '/support',
} as const;

function useShellReady() {
  const { loading: authLoading } = useAuth();
  const summary = useObservabilitySummary();
  const activity = useActivityOps();
  const widgets = useWidgetAnalyticsOps();
  const billing = useBillingOps();
  const audit = useAuditOps();
  const pii = usePiiOps();

  const loading =
    authLoading ||
    summary.loading ||
    activity.loading ||
    widgets.loading ||
    billing.loading ||
    audit.loading ||
    pii.loading;

  const analyticsData = React.useMemo(
    () =>
      mapObservabilityToAnalyticsData(summary.summary, {
        activity: activity.activity,
        widgetSummary: widgets.summary,
        billing: billing.billing,
      }),
    [summary.summary, activity.activity, widgets.summary, billing.billing],
  );

  return {
    loading,
    summary,
    activity,
    widgets,
    billing,
    audit,
    pii,
    analyticsData,
  };
}

export function OperatorAnalyticsPage() {
  const shell = useShellReady();
  if (shell.loading) return <OperatorShellLoading label="Loading analytics…" />;
  return (
    <Analytics
      title={genticAnalyticsPage.title}
      subtitle={genticAnalyticsPage.subtitle}
      basePath={BASE.analytics}
      data={shell.analyticsData}
      onRefresh={() => void shell.summary.refresh()}
    />
  );
}

export function OperatorAnalyticsPerformancePage() {
  const shell = useShellReady();
  if (shell.loading) return <OperatorShellLoading label="Loading performance…" />;
  return (
    <PerformanceDashboard
      title="Performance Dashboard"
      subtitle="Agent activity and response metrics from your tenant."
      data={shell.analyticsData}
    />
  );
}

export function OperatorAnalyticsLeadsPage() {
  const shell = useShellReady();
  if (shell.loading) return <OperatorShellLoading label="Loading widget metrics…" />;
  const leadStats = mapWidgetSummaryToLeadStats(shell.widgets.summary);
  return (
    <LeadMetrics
      title="Widget engagement"
      subtitle="Widget analytics events and session starts for your tenant."
      data={{
        ...shell.analyticsData,
        leadsGenerated: leadStats.sessionStart,
        totalConversations: leadStats.total,
      }}
    />
  );
}

export function OperatorAnalyticsReportsPage() {
  const shell = useShellReady();
  if (shell.loading) return <OperatorShellLoading label="Loading reports…" />;
  return (
    <CustomReports
      title="Custom Reports"
      subtitle="Cross-surface observability summary for your workspace."
      data={shell.analyticsData}
      summaryNote={`Activity (7d): ${shell.summary.summary.activityLast7d} · Billing (30d): $${shell.summary.summary.billingCostLast30d.toFixed(2)}`}
    />
  );
}

export function OperatorSecurityPage() {
  const shell = useShellReady();
  if (shell.loading) return <OperatorShellLoading label="Loading security…" />;
  return (
    <Security
      title={genticSecurityPage.title}
      subtitle={genticSecurityPage.subtitle}
      basePath={BASE.security}
    />
  );
}

export function OperatorSecurityAuditPage() {
  const shell = useShellReady();
  if (shell.loading) return <OperatorShellLoading label="Loading audit logs…" />;
  return (
    <AuditLogs
      title="Audit logs"
      subtitle="Federated feed from activity, integration audit, and scheduler logs."
      auditEvents={mapAuditEntriesToAuditEvents(shell.audit.entries)}
    />
  );
}

export function OperatorSecurityPiiPage() {
  const shell = useShellReady();
  if (shell.loading) return <OperatorShellLoading label="Loading PII stats…" />;
  return <PIIHandling />;
}

export function OperatorSecurityEncryptionPage() {
  return (
    <DataEncryption />
  );
}

export function OperatorSecurityRbacPage() {
  return <RoleBasedAccess />;
}

export function OperatorCompliancePage() {
  const shell = useShellReady();
  if (shell.loading) return <OperatorShellLoading label="Loading compliance…" />;
  return (
    <Compliance />
  );
}

const supportCategoryIcons: Record<string, React.ReactNode> = {
  help: <HelpCenter />,
  'api-docs': <Book />,
  contact: <ContactSupportIcon />,
  training: <School />,
};

const supportCategories = genticSupportPage.categories.map((category) => ({
  id: category.id,
  title: category.title,
  description: category.description,
  icon: supportCategoryIcons[category.id] ?? <HelpCenter />,
  page: category.path.replace(/^\//, ''),
  color: 'primary.main',
}));

export function OperatorSupportPage() {
  return (
    <Support
      title={genticSupportPage.title}
      subtitle={genticSupportPage.subtitle}
      basePath={BASE.support}
      categories={supportCategories}
    />
  );
}

export function OperatorSupportHelpPage() {
  return <HelpCenterPage />;
}

export function OperatorSupportApiDocsPage() {
  return <ApiDocs />;
}

export function OperatorSupportContactPage() {
  return <ContactSupport />;
}

export function OperatorSupportTrainingPage() {
  return <TrainingResources />;
}

export function OperatorBillingPage() {
  const shell = useShellReady();
  if (shell.loading) return <OperatorShellLoading label="Loading billing…" />;
  return (
    <BillingOverview
      title={genticBillingPage.title}
      subtitle={genticBillingPage.subtitle}
      basePath={BASE.billing}
      totalCost={shell.billing.billing.totalCost}
      totalTokens={shell.billing.billing.totalTokens}
      completedCount={shell.billing.billing.completedCount}
      failedCount={shell.billing.billing.failedCount}
      plansNote={genticBillingPage.plansNote}
    />
  );
}

export function OperatorBillingUsagePage() {
  const shell = useShellReady();
  if (shell.loading) return <OperatorShellLoading label="Loading usage…" />;
  return <UsageTracking />;
}

export function OperatorBillingHistoryPage() {
  const shell = useShellReady();
  if (shell.loading) return <OperatorShellLoading label="Loading payment history…" />;
  return <PaymentHistory />;
}

export function OperatorBillingPlansPage() {
  return <SubscriptionPlans />;
}

type AgentOption = {
  id: string;
  name: string;
  status: string;
  configuration: Record<string, unknown> | null;
};

function PlaygroundPreviewInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const agentFromQuery = searchParams.get('agentId') ?? '';
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [agents, setAgents] = React.useState<AgentOption[]>([]);
  const [selectedId, setSelectedId] = React.useState(agentFromQuery);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (authLoading) return;
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    setLoading(true);
    genticAdminFetch<{ agents: AgentOption[] }>('/api/gentic/admin/agents', headers)
      .then((data) => {
        const list = data.agents ?? [];
        setAgents(list);
        if (agentFromQuery && list.some((a) => a.id === agentFromQuery)) {
          setSelectedId(agentFromQuery);
        } else if (list.length === 1) {
          setSelectedId(list[0]!.id);
        } else {
          setSelectedId('');
        }
      })
      .finally(() => setLoading(false));
  }, [authLoading, getAuthHeaders, agentFromQuery]);

  const selected = agents.find((a) => a.id === selectedId) ?? null;
  const config = selected?.configuration ?? {};
  const description =
    typeof config.description === 'string'
      ? config.description
      : typeof config.usageExplanation === 'string'
        ? config.usageExplanation
        : genticPlaygroundPage.defaultDescription;

  const handleAgentChange = (id: string) => {
    setSelectedId(id);
    const params = new URLSearchParams(searchParams.toString());
    if (id) params.set('agentId', id);
    else params.delete('agentId');
    router.replace(`/playground${params.toString() ? `?${params}` : ''}`);
  };

  if (loading || authLoading) {
    return <OperatorShellLoading label="Loading playground…" />;
  }

  const widgetEmbedUrl = process.env.NEXT_PUBLIC_ASKABLE_PLAYGROUND_URL?.trim() ?? '';

  return (
    <Preview
      title={genticPlaygroundPage.title}
      subtitle={genticPlaygroundPage.subtitle}
      agentId={selectedId || undefined}
      agentName={selected?.name}
      agentDescription={description}
      agents={agents.map((a) => ({ id: a.id, name: a.name, status: a.status }))}
      onAgentChange={handleAgentChange}
      statusChip={selected?.status}
      embedNote={genticPlaygroundPage.chatNote}
      widgetEmbedUrl={widgetEmbedUrl || undefined}
      previewPanel={
        selected ? (
          <PlaygroundLiveChat agentId={selected.id} agentName={selected.name} />
        ) : undefined
      }
    />
  );
}

export default function OperatorPlaygroundPage() {
  return (
    <Suspense fallback={<OperatorShellLoading label="Loading playground…" />}>
      <PlaygroundPreviewInner />
    </Suspense>
  );
}
