import type { WorkflowDefinition } from './types';

export type WorkflowCardUi = {
  id: string;
  definitionKey: string;
  definitionVersion: string;
  name: string;
  type: string;
  status: string;
  description: string;
  lastUpdated: string;
  nodeCount: number;
  executionCount: number;
  successRate: number;
};

function mapStatus(status?: string): string {
  const s = (status ?? 'DRAFT').toUpperCase();
  if (s === 'PUBLISHED') return 'Active';
  if (s === 'DEPRECATED') return 'Archived';
  if (s === 'DRAFT') return 'Draft';
  return status ?? 'Draft';
}

function excerptSource(source?: string): string {
  if (!source?.trim()) return 'No workflow source saved yet.';
  const line = source.split('\n').find((l) => l.trim() && !l.startsWith('#'));
  return (line ?? source).trim().slice(0, 160);
}

export function mapDefinitionToWorkflowCard(def: WorkflowDefinition): WorkflowCardUi {
  return {
    id: `${def.definitionKey}@${def.definitionVersion}`,
    definitionKey: def.definitionKey,
    definitionVersion: def.definitionVersion,
    name: def.definitionKey,
    type: 'Workflow',
    status: mapStatus(def.status),
    description: excerptSource(def.sourceMarkdown),
    lastUpdated: def.updatedAt ?? def.createdAt ?? new Date().toISOString(),
    nodeCount: 0,
    executionCount: 0,
    successRate: def.status?.toUpperCase() === 'PUBLISHED' ? 100 : 0,
  };
}

export function computeWorkflowStats(definitions: WorkflowDefinition[]) {
  const cards = definitions.map(mapDefinitionToWorkflowCard);
  return {
    totalWorkflows: cards.length,
    activeWorkflows: cards.filter((w) => w.status === 'Active').length,
    draftWorkflows: cards.filter((w) => w.status === 'Draft').length,
    totalExecutions: 0,
    cards,
  };
}
