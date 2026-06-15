/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  listTenantWorkflowDefinitions: vi.fn(),
  startWorkflowInstance: vi.fn(),
  getWorkflowInstanceStatus: vi.fn(),
  resolveWorkflowDefinitionForTask: vi.fn(),
  createTaskSchedule: vi.fn(),
  listTaskSchedules: vi.fn(),
}));

vi.mock('@/lib/workflow/workflow-manager-client', () => ({
  listTenantWorkflowDefinitions: mocks.listTenantWorkflowDefinitions,
  startWorkflowInstance: mocks.startWorkflowInstance,
  getWorkflowInstanceStatus: mocks.getWorkflowInstanceStatus,
}));

vi.mock('@/lib/workflow/resolve-workflow-definition', () => ({
  resolveWorkflowDefinitionForTask: mocks.resolveWorkflowDefinitionForTask,
}));

vi.mock('@/lib/schedules/task-schedule-service', () => ({
  createTaskSchedule: mocks.createTaskSchedule,
  listTaskSchedules: mocks.listTaskSchedules,
}));

import {
  handleWorkflowToolCall,
  isWorkflowToolName,
} from '@/lib/workflow/execute-workflow-tool-call';

const ctx = {
  sessionId: 'sess-1',
  tenantId: 'tenant-1',
  agentId: 'agent-1',
  userId: 'user-fp',
};

describe('isWorkflowToolName', () => {
  it('recognizes workflow tool names', () => {
    expect(isWorkflowToolName('start_workflow')).toBe(true);
    expect(isWorkflowToolName('schedule_task')).toBe(true);
    expect(isWorkflowToolName('search_products')).toBe(false);
  });
});

describe('handleWorkflowToolCall', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null for non-workflow tools', async () => {
    const result = await handleWorkflowToolCall(
      { id: '1', name: 'send_collected_data', args: {} },
      ctx,
    );
    expect(result).toBeNull();
  });

  it('lists tenant workflows', async () => {
    mocks.listTenantWorkflowDefinitions.mockResolvedValue([
      { definitionKey: 'tenant.lead', definitionVersion: '1.0.0', status: 'PUBLISHED' },
    ]);

    const result = await handleWorkflowToolCall(
      { id: '1', name: 'list_tenant_workflows', args: {} },
      ctx,
    );

    expect(result?.response).toEqual({
      success: true,
      workflows: [{ definitionKey: 'tenant.lead', definitionVersion: '1.0.0', status: 'PUBLISHED' }],
    });
  });

  it('starts workflow and returns instanceId', async () => {
    mocks.resolveWorkflowDefinitionForTask.mockResolvedValue({
      ok: true,
      definition: { definitionKey: 'tenant.lead', definitionVersion: '1.0.0' },
    });
    mocks.startWorkflowInstance.mockResolvedValue({
      ok: true,
      instanceId: 'inst-1',
      dashboardUrl: 'http://wm/instances/inst-1',
    });

    const result = await handleWorkflowToolCall(
      {
        id: '1',
        name: 'start_workflow',
        args: { definitionKey: 'tenant.lead', taskDescription: 'Follow up lead' },
      },
      ctx,
    );

    expect(mocks.startWorkflowInstance).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: 'tenant-1',
        definitionKey: 'tenant.lead',
        inputPayloadJson: expect.objectContaining({ sessionId: 'sess-1', agentId: 'agent-1' }),
      }),
    );
    expect(result?.response).toMatchObject({
      success: true,
      instanceId: 'inst-1',
      definitionKey: 'tenant.lead',
    });
  });

  it('creates schedule via schedule_task alias', async () => {
    mocks.resolveWorkflowDefinitionForTask.mockResolvedValue({
      ok: true,
      definition: { definitionKey: 'tenant.lead', definitionVersion: '1.0.0' },
    });
    mocks.createTaskSchedule.mockResolvedValue({
      id: 'sch-1',
      nextRunAt: new Date('2026-06-15T09:00:00.000Z'),
      workflowDefinitionKey: 'tenant.lead',
      workflowDefinitionVersion: '1.0.0',
      status: 'ACTIVE',
    });

    const result = await handleWorkflowToolCall(
      {
        id: '1',
        name: 'schedule_task',
        args: {
          scheduleKind: 'ONCE',
          runAt: '2026-06-15T09:00:00.000Z',
          taskDescription: 'Remind customer',
        },
      },
      ctx,
    );

    expect(mocks.createTaskSchedule).toHaveBeenCalled();
    expect(result?.response).toMatchObject({
      success: true,
      scheduleId: 'sch-1',
      definitionKey: 'tenant.lead',
    });
  });

  it('returns workflow instance status', async () => {
    mocks.getWorkflowInstanceStatus.mockResolvedValue({
      ok: true,
      instance: { id: 'inst-9', status: 'RUNNING' },
    });

    const result = await handleWorkflowToolCall(
      { id: '1', name: 'get_workflow_status', args: { instanceId: 'inst-9' } },
      ctx,
    );

    expect(mocks.getWorkflowInstanceStatus).toHaveBeenCalledWith('tenant-1', 'inst-9');
    expect(result?.response).toMatchObject({
      success: true,
      instance: { id: 'inst-9', status: 'RUNNING' },
    });
  });
});
