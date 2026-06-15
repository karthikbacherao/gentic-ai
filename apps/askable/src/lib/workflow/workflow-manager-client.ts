/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/workflow/workflow-manager-client
 *
 * Wave 3 (P1X-9c): thin WM HTTP client for instance start and status reads.
 */

import { filterTenantWorkflowDefinitions } from '@/lib/admin/tenant-workflows';
import {
  workflowManagerAuthHeaders,
  workflowManagerBaseUrl,
  workflowManagerInstanceDashboardUrl,
} from '@/lib/admin/service-urls';

export type TenantWorkflowDefinition = {
  definitionKey: string;
  definitionVersion: string;
  status?: string;
  tenantId?: string;
  workflowClass?: string | null;
};

export type WmInstanceSummary = {
  id: string;
  status?: string;
  definitionKey?: string;
  definitionVersion?: string;
  task?: string;
  createdAt?: string;
  updatedAt?: string;
};

export async function listTenantWorkflowDefinitions(
  tenantId: string,
): Promise<TenantWorkflowDefinition[]> {
  const wmBase = workflowManagerBaseUrl();
  if (wmBase) {
    const res = await fetch(`${wmBase}/api/v1/definitions`, {
      headers: workflowManagerAuthHeaders(),
    });
    if (res.ok) {
      const json = await res.json();
      return filterTenantWorkflowDefinitions(
        (json.definitions ?? []).filter(
          (d: { tenantId?: string }) => d.tenantId === tenantId,
        ),
      );
    }
  }

  const prisma = (await import('@repo/database')).default;
  return filterTenantWorkflowDefinitions(
    await prisma.askableWmDefinition.findMany({
      where: { tenantId, workflowClass: 'TENANT', status: 'PUBLISHED' },
      orderBy: [{ definitionKey: 'asc' }, { definitionVersion: 'desc' }],
      select: {
        definitionKey: true,
        definitionVersion: true,
        status: true,
        tenantId: true,
        workflowClass: true,
      },
    }),
  );
}

export async function startWorkflowInstance(input: {
  tenantId: string;
  userId?: string;
  definitionKey: string;
  definitionVersion: string;
  task?: string;
  inputPayloadJson?: Record<string, unknown>;
  idempotencyKey: string;
  registrationSource?: string;
}): Promise<{ ok: boolean; instanceId?: string; dashboardUrl?: string | null; error?: string; raw?: unknown }> {
  const wmBase = workflowManagerBaseUrl();
  if (!wmBase) {
    return { ok: false, error: 'WORKFLOW_MANAGER_BASE_URL is not configured' };
  }

  const res = await fetch(`${wmBase}/api/v1/instances`, {
    method: 'POST',
    headers: {
      ...workflowManagerAuthHeaders(),
      'Idempotency-Key': input.idempotencyKey,
    },
    body: JSON.stringify({
      tenantId: input.tenantId,
      userId: input.userId,
      definitionKey: input.definitionKey,
      definitionVersion: input.definitionVersion,
      task: input.task ?? 'Started from Askable',
      inputPayloadJson: input.inputPayloadJson ?? {},
      registrationSource: input.registrationSource ?? 'askable-runtime',
    }),
  });

  const json = await res.json();
  const instanceId =
    typeof json.instance?.id === 'string'
      ? json.instance.id
      : typeof json.id === 'string'
        ? json.id
        : undefined;

  return {
    ok: res.ok,
    instanceId,
    dashboardUrl: instanceId ? workflowManagerInstanceDashboardUrl(instanceId) : null,
    error: res.ok ? undefined : (typeof json.error === 'string' ? json.error : 'Failed to start workflow'),
    raw: json,
  };
}

export async function getWorkflowInstanceStatus(
  tenantId: string,
  instanceId: string,
): Promise<{ ok: boolean; instance?: WmInstanceSummary; error?: string }> {
  const wmBase = workflowManagerBaseUrl();
  if (!wmBase) {
    return { ok: false, error: 'WORKFLOW_MANAGER_BASE_URL is not configured' };
  }

  const url = new URL(`${wmBase}/api/v1/instances/${encodeURIComponent(instanceId)}`);
  url.searchParams.set('tenantId', tenantId);

  const res = await fetch(url.toString(), { headers: workflowManagerAuthHeaders() });
  const json = await res.json();
  if (!res.ok) {
    return {
      ok: false,
      error: typeof json.error === 'string' ? json.error : 'Failed to load workflow status',
    };
  }

  const instance = (json.instance ?? json) as WmInstanceSummary;
  return { ok: true, instance };
}
