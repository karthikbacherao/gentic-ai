import type { FieldContext } from './types';

export function artifactPayloadCtx(input: {
  tenantId: string;
  userId: string;
  artifactKey: string;
  version: number;
  rowId?: string;
}): FieldContext {
  return {
    table: 'founder_stage_artifact',
    column: 'payload',
    tenantId: input.tenantId,
    userId: input.userId,
    rowId: input.rowId,
    logicalKey: `${input.artifactKey}:v${input.version}`,
  };
}

export function factValueCtx(input: {
  tenantId: string;
  userId: string;
  factKey: string;
  rowId?: string;
}): FieldContext {
  return {
    table: 'founder_workspace_fact',
    column: 'value',
    tenantId: input.tenantId,
    userId: input.userId,
    rowId: input.rowId,
    logicalKey: input.factKey,
  };
}

export function eventPayloadCtx(input: {
  tenantId: string;
  userId: string;
  eventType: string;
  rowId?: string;
}): FieldContext {
  return {
    table: 'founder_workspace_event',
    column: 'payload',
    tenantId: input.tenantId,
    userId: input.userId,
    rowId: input.rowId,
    logicalKey: input.eventType,
  };
}

export function userFieldCtx(
  tenantId: string,
  userId: string,
  column: 'email' | 'name',
  rowId?: string,
): FieldContext {
  return {
    table: 'users',
    column,
    tenantId,
    userId,
    rowId,
    logicalKey: userId,
  };
}

export function waitlistFieldCtx(
  tenantId: string,
  emailOrHash: string,
  column: 'email' | 'background' | 'stage' | 'bottleneck' | 'metadata',
  rowId?: string,
): FieldContext {
  return {
    table: 'waitlist',
    column,
    tenantId,
    userId: 'anonymous',
    rowId,
    logicalKey: emailOrHash,
  };
}

export function eventAnalyticsCtx(
  tenantId: string,
  column: 'userAgent' | 'properties',
  sessionId: string | null,
  rowId?: string,
): FieldContext {
  return {
    table: 'events',
    column,
    tenantId,
    userId: 'anonymous',
    rowId,
    logicalKey: sessionId || 'anon',
  };
}

export function uploadFieldCtx(input: {
  tenantId: string;
  userId: string;
  column: 'filename' | 'parseJson' | 'body';
  storageKey: string;
  rowId?: string;
}): FieldContext {
  return {
    table: input.column === 'body' ? 'founder_upload_blob' : 'founder_upload',
    column: input.column,
    tenantId: input.tenantId,
    userId: input.userId,
    rowId: input.rowId,
    logicalKey: input.storageKey,
  };
}

export function researchJobFieldCtx(input: {
  tenantId: string;
  userId: string;
  jobId: string;
  column: string;
}): FieldContext {
  return {
    table: 'ideation_research_job',
    column: input.column,
    tenantId: input.tenantId,
    userId: input.userId,
    rowId: input.jobId,
    logicalKey: input.jobId,
  };
}
