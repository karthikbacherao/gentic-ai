import { filterTenantWorkflowDefinitions } from '@/lib/gentic/admin/tenant-workflows';
import {
  workflowManagerAuthHeaders,
  workflowManagerBaseUrl,
  workflowManagerInstanceDashboardUrl,
} from '@/lib/gentic/admin/service-urls';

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
      task: input.task ?? 'Started from Gentic Dashboard',
      inputPayloadJson: input.inputPayloadJson ?? {},
      registrationSource: input.registrationSource ?? 'gentic-dashboard',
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
