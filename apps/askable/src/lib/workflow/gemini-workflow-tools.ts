/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/workflow/gemini-workflow-tools
 *
 * Wave 3 (P1X-1d, P1X-9e): Gemini function declarations for workflow + schedule tools.
 */

import { SessionInfo } from '@/lib/websocket/protocols/types';

export function buildWorkflowTools(session: SessionInfo): Array<{ functionDeclarations: unknown[] }> | undefined {
  if (!session.enableWorkflowTools || !session.tenantId) {
    return undefined;
  }

  return [
    {
      functionDeclarations: [
        {
          name: 'list_tenant_workflows',
          description:
            'List workflow definitions available for this tenant. Use before starting or scheduling a workflow when you need to know valid definition keys.',
          parameters: {
            type: 'OBJECT',
            properties: {},
            required: [],
          },
        },
        {
          name: 'start_workflow',
          description:
            'Start a tenant workflow immediately in Workflow Manager. Use when the user wants something done now (e.g. send follow-up email, notify sales). Provide definitionKey when known, otherwise taskDescription to match a workflow.',
          parameters: {
            type: 'OBJECT',
            properties: {
              definitionKey: {
                type: 'STRING',
                description: 'Workflow definition key (preferred when known from list_tenant_workflows).',
              },
              definitionVersion: {
                type: 'STRING',
                description: 'Optional version; defaults to latest published version for the key.',
              },
              taskDescription: {
                type: 'STRING',
                description: 'Natural-language description of what to run; used to match a workflow when definitionKey is omitted.',
              },
              payloadJson: {
                type: 'STRING',
                description:
                  'Optional JSON object as a string, merged into the workflow input (e.g. {"source":"voice"}).',
              },
            },
            required: [],
          },
        },
        {
          name: 'schedule_workflow',
          description:
            'Schedule a tenant workflow to run later (one-time) or on a recurring cron. Use when the user asks to run something at a specific time or on a schedule.',
          parameters: {
            type: 'OBJECT',
            properties: {
              definitionKey: { type: 'STRING', description: 'Workflow definition key.' },
              definitionVersion: { type: 'STRING', description: 'Optional workflow version.' },
              taskDescription: {
                type: 'STRING',
                description: 'What the scheduled run should accomplish; also used to match workflow if definitionKey omitted.',
              },
              scheduleKind: {
                type: 'STRING',
                description: 'ONCE for a single run, CRON for recurring.',
                enum: ['ONCE', 'CRON'],
              },
              runAt: {
                type: 'STRING',
                description: 'ISO-8601 datetime for one-time schedules (required when scheduleKind is ONCE).',
              },
              cronExpression: {
                type: 'STRING',
                description: '5-field cron expression (required when scheduleKind is CRON), e.g. "0 9 * * 1".',
              },
              timeZone: {
                type: 'STRING',
                description: 'IANA timezone, e.g. Asia/Kolkata. Defaults to UTC.',
              },
              payloadJson: {
                type: 'STRING',
                description: 'Optional JSON object as a string for the workflow input.',
              },
            },
            required: ['scheduleKind'],
          },
        },
        {
          name: 'get_workflow_status',
          description: 'Get the status of a workflow instance by instanceId returned from start_workflow.',
          parameters: {
            type: 'OBJECT',
            properties: {
              instanceId: { type: 'STRING', description: 'Workflow Manager instance id.' },
            },
            required: ['instanceId'],
          },
        },
        {
          name: 'schedule_task',
          description:
            'Alias for schedule_workflow — schedule a background task implemented as a tenant workflow.',
          parameters: {
            type: 'OBJECT',
            properties: {
              definitionKey: { type: 'STRING' },
              definitionVersion: { type: 'STRING' },
              taskDescription: { type: 'STRING' },
              scheduleKind: { type: 'STRING', enum: ['ONCE', 'CRON'] },
              runAt: { type: 'STRING' },
              cronExpression: { type: 'STRING' },
              timeZone: { type: 'STRING' },
              payloadJson: {
                type: 'STRING',
                description: 'Optional JSON object as a string for the workflow input.',
              },
            },
            required: ['scheduleKind'],
          },
        },
        {
          name: 'list_scheduled_tasks',
          description: 'List active and recent scheduled workflow tasks for this tenant or agent.',
          parameters: {
            type: 'OBJECT',
            properties: {
              status: {
                type: 'STRING',
                description: 'Optional filter: ACTIVE, CANCELLED, COMPLETED, FAILED.',
              },
            },
            required: [],
          },
        },
      ],
    },
  ];
}

export const WORKFLOW_TOOL_NAMES = new Set([
  'list_tenant_workflows',
  'start_workflow',
  'schedule_workflow',
  'get_workflow_status',
  'schedule_task',
  'list_scheduled_tasks',
]);
