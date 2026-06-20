'use client';

import * as React from 'react';
import {
  compiledWorkflowGraphSchema,
  type CompiledWorkflowGraph,
} from '@repo/lib/gentic/wm/compiled-graph-schemas';
import { getWorkflowStepById } from '@repo/lib/gentic/wm/graph-nav';
import { useAuth } from '@/contexts/AuthContext';
import { genticWorkflowsPage } from '@/cms/gentic-dashboard';
import {
  genticAdminFetch,
  genticWorkflowInstancesPath,
  genticWorkflowsPath,
} from '@/lib/gentic/admin/workflow-fetch';
import type { DependencyIssue, WorkflowDefinition } from './types';

export type WorkflowOpsMessage = { type: 'success' | 'error'; text: string } | null;

export type WorkflowCompileDiagnostic = { level?: string; message?: string };

function parseCompiledGraph(raw: unknown): CompiledWorkflowGraph | null {
  if (!raw) return null;
  const parsed = compiledWorkflowGraphSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function useWorkflowOps() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [definitions, setDefinitions] = React.useState<WorkflowDefinition[]>([]);
  const [definitionKey, setDefinitionKey] = React.useState('tenant.workflow');
  const [definitionVersion, setDefinitionVersion] = React.useState('1.0.0');
  const [workflowSource, setWorkflowSource] = React.useState<string>(genticWorkflowsPage.defaultSource);
  const [selectedKey, setSelectedKey] = React.useState('');
  const [compiledGraph, setCompiledGraph] = React.useState<CompiledWorkflowGraph | null>(null);
  const [selectedStepId, setSelectedStepId] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<WorkflowOpsMessage>(null);
  const [validationIssues, setValidationIssues] = React.useState<DependencyIssue[]>([]);
  const [compileDiagnostics, setCompileDiagnostics] = React.useState<WorkflowCompileDiagnostic[]>([]);
  const [lastInstanceUrl, setLastInstanceUrl] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await genticAdminFetch<{ definitions: WorkflowDefinition[] }>(
        genticWorkflowsPath,
        headers,
      );
      setDefinitions(data.definitions ?? []);
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Failed to load workflows' });
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    if (authLoading) return;
    void refresh();
  }, [authLoading, refresh]);

  const versionsForKey = React.useMemo(
    () =>
      definitions
        .filter((d) => d.definitionKey === selectedKey)
        .sort((a, b) =>
          b.definitionVersion.localeCompare(a.definitionVersion, undefined, { numeric: true }),
        ),
    [definitions, selectedKey],
  );

  const selectedStep = React.useMemo(() => {
    if (!compiledGraph || !selectedStepId) return null;
    return getWorkflowStepById(compiledGraph, selectedStepId);
  }, [compiledGraph, selectedStepId]);

  const loadDefinition = React.useCallback((def: WorkflowDefinition) => {
    setSelectedKey(def.definitionKey);
    setDefinitionKey(def.definitionKey);
    setDefinitionVersion(def.definitionVersion);
    if (def.sourceMarkdown) setWorkflowSource(def.sourceMarkdown);
    const graph = parseCompiledGraph(def.compiledGraphJson);
    setCompiledGraph(graph);
    setSelectedStepId(graph?.steps[0]?.stepId ?? null);
    setValidationIssues([]);
    setCompileDiagnostics([]);
    setMessage(null);
  }, []);

  const compile = React.useCallback(async () => {
    setBusy(true);
    setMessage(null);
    setValidationIssues([]);
    setCompileDiagnostics([]);
    setLastInstanceUrl(null);

    const applyCompileResult = (result: {
      message?: string;
      dependencyIssues?: DependencyIssue[];
      compiledGraph?: unknown;
      diagnostics?: WorkflowCompileDiagnostic[];
    }) => {
      setValidationIssues(result.dependencyIssues ?? []);
      setCompileDiagnostics(result.diagnostics ?? []);
      const graph = parseCompiledGraph(result.compiledGraph);
      if (graph) {
        setCompiledGraph(graph);
        setSelectedStepId(graph.steps[0]?.stepId ?? null);
      }
    };

    try {
      const result = await genticAdminFetch<{
        message?: string;
        dependencyIssues?: DependencyIssue[];
        compiledGraph?: unknown;
        diagnostics?: WorkflowCompileDiagnostic[];
      }>(genticWorkflowsPath, getAuthHeaders(), {
        method: 'POST',
        body: JSON.stringify({
          action: 'compile',
          workflowSource,
          inputFormat: 'markdown',
        }),
      });
      applyCompileResult(result);
      setMessage({
        type: 'success',
        text: result.message ?? genticWorkflowsPage.compileSuccessMessage,
      });
      return true;
    } catch (e) {
      const err = e as Error & {
        dependencyIssues?: DependencyIssue[];
        diagnostics?: WorkflowCompileDiagnostic[];
        compiledGraph?: unknown;
      };
      applyCompileResult(err);
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Compile failed' });
      return false;
    } finally {
      setBusy(false);
    }
  }, [getAuthHeaders, workflowSource]);

  const register = React.useCallback(async () => {
    setBusy(true);
    setMessage(null);
    setValidationIssues([]);
    setLastInstanceUrl(null);
    try {
      await genticAdminFetch(genticWorkflowsPath, getAuthHeaders(), {
        method: 'POST',
        body: JSON.stringify({
          action: 'register',
          definitionKey,
          definitionVersion,
          workflowSource,
          status: 'PUBLISHED',
          compile: true,
        }),
      });
      setMessage({ type: 'success', text: 'Workflow registered' });
      await refresh();
      return true;
    } catch (e) {
      const err = e as Error & { dependencyIssues?: DependencyIssue[] };
      setValidationIssues(err.dependencyIssues ?? []);
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Register failed' });
      return false;
    } finally {
      setBusy(false);
    }
  }, [definitionKey, definitionVersion, getAuthHeaders, refresh, workflowSource]);

  const runWorkflow = React.useCallback(
    async (override?: { definitionKey: string; definitionVersion: string }) => {
      const key = override?.definitionKey ?? definitionKey;
      const version = override?.definitionVersion ?? definitionVersion;
      setBusy(true);
      setMessage(null);
      setLastInstanceUrl(null);
      try {
        const result = await genticAdminFetch<{ instanceId?: string; dashboardUrl?: string | null }>(
          genticWorkflowInstancesPath,
          getAuthHeaders(),
          {
            method: 'POST',
            body: JSON.stringify({
              definitionKey: key,
              definitionVersion: version,
              task: 'Manual run from Gentic dashboard',
            }),
          },
        );
        setLastInstanceUrl(result.dashboardUrl ?? null);
        setMessage({
          type: 'success',
          text: result.instanceId
            ? `Started instance ${result.instanceId}`
            : 'Workflow instance started',
        });
        return true;
      } catch (e) {
        setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Run failed' });
        return false;
      } finally {
        setBusy(false);
      }
    },
    [definitionKey, definitionVersion, getAuthHeaders],
  );

  return {
    authLoading,
    definitions,
    definitionKey,
    setDefinitionKey,
    definitionVersion,
    setDefinitionVersion,
    workflowSource,
    setWorkflowSource,
    selectedKey,
    compiledGraph,
    selectedStepId,
    setSelectedStepId,
    selectedStep,
    loading,
    busy,
    message,
    setMessage,
    validationIssues,
    compileDiagnostics,
    lastInstanceUrl,
    versionsForKey,
    refresh,
    loadDefinition,
    compile,
    register,
    runWorkflow,
  };
}
