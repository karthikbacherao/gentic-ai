export type WorkflowDefinition = {
  id?: string;
  definitionKey: string;
  definitionVersion: string;
  status?: string;
  policySnapshotHash?: string;
  sourceMarkdown?: string;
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
