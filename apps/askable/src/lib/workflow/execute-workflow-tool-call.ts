/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/workflow/execute-workflow-tool-call
 *
 * Wave 3 (P1X-1d, P1X-9c–e): runtime handlers for workflow + schedule Gemini tools.
 */

import { createLogger } from '@/lib/utils/logger';
import type { GeminiFunctionCall, GeminiFunctionResponse } from '@/lib/websocket/protocols/gemini-connection';
import { WORKFLOW_TOOL_NAMES } from './gemini-workflow-tools';
import { resolveWorkflowDefinitionForTask } from './resolve-workflow-definition';
import {
  getWorkflowInstanceStatus,
  listTenantWorkflowDefinitions,
  startWorkflowInstance,
} from './workflow-manager-client';
import {
  createTaskSchedule,
  listTaskSchedules,
  type ScheduleKind,
} from '@/lib/schedules/task-schedule-service';

const logger = createLogger('workflow-tool-call');

export type WorkflowToolSessionContext = {
  sessionId: string;
  tenantId: string;
  agentId: string;
  userId?: string;
};

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return undefined;
}

/** Accept object or JSON string (Gemini Live prefers STRING schema for nested payloads). */
function asPayloadRecord(value: unknown): Record<string, unknown> {
  if (typeof value === 'string' && value.trim()) {
    try {
      return asRecord(JSON.parse(value)) ?? {};
    } catch {
      return {};
    }
  }
  return asRecord(value) ?? {};
}

function parseRunAt(value: unknown): Date | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export function isWorkflowToolName(name: string): boolean {
  return WORKFLOW_TOOL_NAMES.has(name);
}

export async function handleWorkflowToolCall(
  functionCall: GeminiFunctionCall,
  ctx: WorkflowToolSessionContext,
): Promise<GeminiFunctionResponse | null> {
  const { name, id, args } = functionCall;
  if (!isWorkflowToolName(name)) return null;

  const argRecord = asRecord(args) ?? {};

  try {
    switch (name) {
      case 'list_tenant_workflows': {
        const definitions = await listTenantWorkflowDefinitions(ctx.tenantId);
        return {
          id,
          name,
          response: {
            success: true,
            workflows: definitions.map((d) => ({
              definitionKey: d.definitionKey,
              definitionVersion: d.definitionVersion,
              status: d.status,
            })),
          },
        };
      }

      case 'start_workflow': {
        const resolved = await resolveWorkflowDefinitionForTask(ctx.tenantId, {
          definitionKey: typeof argRecord.definitionKey === 'string' ? argRecord.definitionKey : undefined,
          taskDescription:
            typeof argRecord.taskDescription === 'string' ? argRecord.taskDescription : undefined,
        });
        if (resolved.ok === false) {
          return {
            id,
            name,
            response: {
              success: false,
              error: resolved.error,
              candidates: resolved.candidates?.map((c) => c.definitionKey),
            },
          };
        }

        const definitionVersion =
          (typeof argRecord.definitionVersion === 'string' && argRecord.definitionVersion.trim()) ||
          resolved.definition.definitionVersion;

        const payloadJson = asPayloadRecord(argRecord.payloadJson);
        const started = await startWorkflowInstance({
          tenantId: ctx.tenantId,
          userId: ctx.userId,
          definitionKey: resolved.definition.definitionKey,
          definitionVersion,
          task:
            (typeof argRecord.taskDescription === 'string' && argRecord.taskDescription) ||
            `Voice session ${ctx.sessionId}`,
          inputPayloadJson: {
            ...payloadJson,
            sessionId: ctx.sessionId,
            agentId: ctx.agentId,
          },
          idempotencyKey: `askable-voice-${ctx.sessionId}-${resolved.definition.definitionKey}-${Date.now()}`,
          registrationSource: 'askable-voice',
        });

        return {
          id,
          name,
          response: started.ok
            ? {
                success: true,
                instanceId: started.instanceId,
                dashboardUrl: started.dashboardUrl,
                definitionKey: resolved.definition.definitionKey,
                definitionVersion,
              }
            : { success: false, error: started.error },
        };
      }

      case 'schedule_workflow':
      case 'schedule_task': {
        const scheduleKind = argRecord.scheduleKind as ScheduleKind;
        const resolved = await resolveWorkflowDefinitionForTask(ctx.tenantId, {
          definitionKey: typeof argRecord.definitionKey === 'string' ? argRecord.definitionKey : undefined,
          taskDescription:
            typeof argRecord.taskDescription === 'string' ? argRecord.taskDescription : undefined,
        });
        if (resolved.ok === false) {
          return {
            id,
            name,
            response: { success: false, error: resolved.error, candidates: resolved.candidates?.map((c) => c.definitionKey) },
          };
        }

        const definitionVersion =
          (typeof argRecord.definitionVersion === 'string' && argRecord.definitionVersion.trim()) ||
          resolved.definition.definitionVersion;

        const schedule = await createTaskSchedule({
          tenantId: ctx.tenantId,
          userId: ctx.userId,
          agentId: ctx.agentId,
          workflowDefinitionKey: resolved.definition.definitionKey,
          workflowDefinitionVersion: definitionVersion,
          scheduleKind,
          cronExpression:
            typeof argRecord.cronExpression === 'string' ? argRecord.cronExpression : undefined,
          runAt: parseRunAt(argRecord.runAt),
          timeZone: typeof argRecord.timeZone === 'string' ? argRecord.timeZone : 'UTC',
          payloadJson: {
            ...asPayloadRecord(argRecord.payloadJson),
            sessionId: ctx.sessionId,
            agentId: ctx.agentId,
          },
          taskDescription:
            (typeof argRecord.taskDescription === 'string' && argRecord.taskDescription) ||
            `Scheduled from voice session ${ctx.sessionId}`,
        });

        return {
          id,
          name,
          response: {
            success: true,
            scheduleId: schedule.id,
            nextRunAt: schedule.nextRunAt?.toISOString(),
            definitionKey: schedule.workflowDefinitionKey,
            definitionVersion: schedule.workflowDefinitionVersion,
            status: schedule.status,
          },
        };
      }

      case 'list_scheduled_tasks': {
        const status =
          typeof argRecord.status === 'string' ? (argRecord.status as 'ACTIVE' | 'CANCELLED' | 'COMPLETED' | 'FAILED') : undefined;
        const rows = await listTaskSchedules({
          tenantId: ctx.tenantId,
          agentId: ctx.agentId,
          status,
          limit: 20,
        });
        return {
          id,
          name,
          response: {
            success: true,
            schedules: rows.map((r) => ({
              scheduleId: r.id,
              definitionKey: r.workflowDefinitionKey,
              definitionVersion: r.workflowDefinitionVersion,
              scheduleKind: r.scheduleKind,
              status: r.status,
              nextRunAt: r.nextRunAt?.toISOString(),
              lastRunAt: r.lastRunAt?.toISOString(),
              lastRunInstanceId: r.lastRunInstanceId,
              taskDescription: r.taskDescription,
            })),
          },
        };
      }

      case 'get_workflow_status': {
        const instanceId = typeof argRecord.instanceId === 'string' ? argRecord.instanceId.trim() : '';
        if (!instanceId) {
          return { id, name, response: { success: false, error: 'instanceId is required' } };
        }
        const status = await getWorkflowInstanceStatus(ctx.tenantId, instanceId);
        return {
          id,
          name,
          response: status.ok
            ? { success: true, instance: status.instance }
            : { success: false, error: status.error },
        };
      }

      default:
        return null;
    }
  } catch (error) {
    logger.error('Workflow tool call failed', { name, error });
    return {
      id,
      name,
      response: {
        success: false,
        error: error instanceof Error ? error.message : 'Workflow tool failed',
      },
    };
  }
}
