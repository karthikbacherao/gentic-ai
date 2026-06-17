import type { CompiledWorkflowGraph } from '@repo/lib/gentic/wm/compiled-graph-schemas';

export type WorkflowDefinition = {
  id?: string;
  definitionKey: string;
  definitionVersion: string;
  status?: string;
  policySnapshotHash?: string;
  sourceMarkdown?: string;
  compiledGraphJson?: CompiledWorkflowGraph | null;
  createdAt?: string;
  updatedAt?: string;
};

export type DependencyIssue = {
  level: string;
  stepId?: string;
  code: string;
  message: string;
};

export type TaskScheduleRow = {
  id: string;
  agentId?: string | null;
  workflowDefinitionKey: string;
  workflowDefinitionVersion: string;
  scheduleKind: string;
  cronExpression?: string | null;
  runAt?: string | null;
  timeZone: string;
  status: string;
  nextRunAt?: string | null;
  lastRunAt?: string | null;
  lastRunInstanceId?: string | null;
  taskDescription?: string | null;
  dashboardUrl?: string | null;
  createdAt: string;
};

export type WorkflowTransitionRow = {
  id: string;
  seq: number;
  type: string;
  stepId?: string | null;
  shardId?: string | null;
  actorType: string;
  actorId?: string | null;
  createdAt: string;
  payloadJson?: unknown;
};

export type WorkflowInstanceRow = {
  id: string;
  definitionKey: string;
  definitionVersion: string;
  status: string;
  currentStepId?: string | null;
  correlationId: string;
  startedAt: string;
  updatedAt: string;
  dashboardUrl?: string | null;
  transitions: WorkflowTransitionRow[];
  compiledGraphJson?: CompiledWorkflowGraph | null;
  sourceMarkdown?: string | null;
  inputPayloadJson?: unknown;
};
