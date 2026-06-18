'use client';

import * as React from 'react';
import { Suspense } from 'react';
import { Typography } from '@mui/material';
import { useAuth } from '@/contexts/AuthContext';
import { genticAgentCreateTemplates } from '@/cms/gentic-dashboard';
import { parseJsonResponse } from '@/lib/gentic/admin/fetch-json';
import { CreateAgentSkeleton } from '@/lib/ui/loading-states';
import CreateAgentClient from './CreateAgentClient';

type LoaderProps = React.ComponentProps<typeof CreateAgentClient>;

export default function CreateAgentApiLoader() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [data, setData] = React.useState<LoaderProps | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    async function load() {
      try {
        const headers = getAuthHeaders();
        const [agentsRes, collectionsRes, workflowsRes] = await Promise.all([
          fetch('/api/gentic/admin/agents', { headers }),
          fetch('/api/gentic/admin/knowledge/collections', { headers }),
          fetch('/api/gentic/admin/workflows', { headers }),
        ]);

        const agentsJson = await parseJsonResponse<{ agents?: Array<Record<string, unknown>>; error?: string }>(
          agentsRes,
        );
        const collectionsJson = collectionsRes.ok
          ? await parseJsonResponse<{ collections?: Array<Record<string, unknown>> }>(collectionsRes)
          : { collections: [] as Array<Record<string, unknown>> };
        const workflowsJson = workflowsRes.ok
          ? await parseJsonResponse<{ definitions?: Array<Record<string, unknown>> }>(workflowsRes)
          : { definitions: [] as Array<Record<string, unknown>> };

        if (!agentsRes.ok) {
          throw new Error(agentsJson.error ?? 'Failed to load agents');
        }

        const agentTemplates = [
          ...genticAgentCreateTemplates.map((template) => ({
            ...template,
            features: [...template.features],
            useCases: [...template.useCases],
            knowledgeSourceIds: [...template.knowledgeSourceIds],
            workflowIds: [...template.workflowIds],
          })),
          ...((agentsJson.agents as Array<Record<string, unknown>>) ?? []).map((agent) => ({
            id: `clone-${agent.id}`,
            name: `Clone: ${agent.name}`,
            description:
              typeof (agent.configuration as Record<string, unknown> | null)?.description === 'string'
                ? ((agent.configuration as Record<string, unknown>).description as string)
                : `Based on ${agent.name}`,
            category: String(agent.type ?? 'general'),
            icon: '🤖',
            features: ['AskbAgent'],
            estimatedSetupTime: '5 min',
            useCases: ['Operator clone'],
            type: String(agent.type ?? 'support'),
            status: 'draft',
            configuration: agent.configuration ?? {},
            knowledgeSourceIds: (agent.knowledgeSourceIds as string[]) ?? [],
            workflowIds: [],
          })),
        ];

        const knowledgeSources = ((collectionsJson.collections as Array<Record<string, unknown>>) ?? []).map(
          (collection) => ({
            id: String(collection.id),
            name: String(collection.name ?? collection.key),
            type: 'collection',
            status: 'active',
            source: collection,
            metadata: {},
            indexing: {},
            accessControl: {},
          }),
        );

        const workflows = ((workflowsJson.definitions as Array<Record<string, unknown>>) ?? []).map((wf) => ({
          id: String(wf.id),
          name: String(wf.definitionKey ?? wf.id),
          description: String(wf.status ?? ''),
          type: 'workflow',
          status: String(wf.status ?? 'DRAFT').toLowerCase(),
          triggers: [],
          steps: [],
          conditions: [],
          actions: [],
          metadata: wf,
        }));

        if (!cancelled) {
          setData({
            initialTemplates: agentTemplates,
            initialKnowledgeSources: knowledgeSources,
            initialWorkflows: workflows,
            initialCategories: ['All Categories', ...new Set(agentTemplates.map((t) => t.category))],
            initialTypes: ['All Types', ...new Set(agentTemplates.map((t) => t.type))],
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load create-agent data');
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [authLoading, getAuthHeaders]);

  if (authLoading || (!data && !error)) {
    return <CreateAgentSkeleton />;
  }

  if (error || !data) {
    return <Typography color="error">{error ?? 'Failed to load'}</Typography>;
  }

  return (
    <Suspense fallback={<CreateAgentSkeleton />}>
      <CreateAgentClient {...data} />
    </Suspense>
  );
}
