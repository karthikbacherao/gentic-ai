import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import {
  ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured,
  getWorkflowManagerMemoryDefinitionRegistrationStatus,
} from '@/lib/workflow-manager-client';

/**
 * Operator-safe sweep runtime posture (no secrets):
 * - whether cron bearer is configured
 * - effective cron scope (`mem:sweep` default, optional `mem:*`)
 * - whether webhook egress is configured
 */
export async function GET(request: Request): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.READ]);
  if (forbidden) return forbidden;

  const cronConfigured = !!process.env.AGENT_MEM_SWEEP_CRON_SECRET?.trim();
  const cronScope = (process.env.AGENT_MEM_SWEEP_CRON_SCOPE?.trim() || MEM_SCOPE.SWEEP) as
    | typeof MEM_SCOPE.SWEEP
    | typeof MEM_SCOPE.WILDCARD;
  const workflowWebhookConfigured = !!process.env.AGENT_MEM_WORKFLOW_WEBHOOK_URL?.trim();
  const wm = getWorkflowManagerMemoryDefinitionRegistrationStatus();

  return Response.json({
    tenantId: auth.tenantId,
    sweepAuth: {
      cronConfigured,
      cronScope,
    },
    workflowWebhookConfigured,
    workflowManager: wm,
  });
}

/**
 * Manual operator action: prime WM definition registration in-process (debug/admin surface).
 */
export async function POST(request: Request): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.WRITE]);
  if (forbidden) return forbidden;

  const primed = await ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured();
  const wm = getWorkflowManagerMemoryDefinitionRegistrationStatus();
  return Response.json({
    tenantId: auth.tenantId,
    primed,
    workflowManager: wm,
  });
}
