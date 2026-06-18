'use client';

import * as React from 'react';
import { Box, Typography } from '@mui/material';
import { useAuth } from '@/contexts/AuthContext';
import TemplatesClient from '@/app/ai-agent/templates/TemplatesClient';
import { parseJsonResponse } from '@/lib/gentic/admin/fetch-json';
import { TemplatesSkeleton } from '@/lib/ui/loading-states';
import {
  buildTemplateCategories,
  buildTemplateStats,
  mapAgentRecords,
  mapCmsTemplates,
} from '@/lib/gentic/templates/agent-template-mappers';

export default function OperatorTemplatesPage() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [ready, setReady] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [templates, setTemplates] = React.useState<React.ComponentProps<typeof TemplatesClient>['initialTemplates']>([]);
  const [categories, setCategories] = React.useState<string[]>(['All Categories']);
  const [stats, setStats] = React.useState<React.ComponentProps<typeof TemplatesClient>['initialStats']>({
    totalTemplates: 0,
    customTemplates: 0,
    mostUsedTemplate: { name: 'No templates', usageCount: 0 },
    averageUsage: 0,
  });

  React.useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    async function load() {
      try {
        const headers = getAuthHeaders();
        const response = await fetch('/api/gentic/admin/agents', {
          headers,
          cache: 'no-store',
        });
        const json = await parseJsonResponse<{ agents?: Array<Record<string, unknown>>; error?: string }>(
          response,
        );
        if (!response.ok) {
          throw new Error(json.error ?? 'Failed to load agents');
        }

        const cmsTemplates = mapCmsTemplates();
        const agentTemplates = mapAgentRecords(
          (json.agents as Array<Record<string, unknown>>) ?? [],
        );
        const allTemplates = [...cmsTemplates, ...agentTemplates];

        if (!cancelled) {
          setTemplates(allTemplates);
          setCategories(buildTemplateCategories(allTemplates));
          setStats(buildTemplateStats(allTemplates));
          setReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load templates');
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [authLoading, getAuthHeaders]);

  if (authLoading || (!ready && !error)) {
    return <TemplatesSkeleton />;
  }

  if (error) {
    return (
      <Box sx={{ py: 4 }}>
        <Typography color="error">{error}</Typography>
      </Box>
    );
  }

  return (
    <TemplatesClient
      initialTemplates={templates}
      initialCategories={categories}
      initialStats={stats}
    />
  );
}
