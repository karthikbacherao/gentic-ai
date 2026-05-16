import {
  buildHitlApprovalEmailHtml,
  buildHitlApprovalEmailText,
  buildHitlResolveUrls,
  resolveHitlStepConfigForDispatch,
  type WorkflowDispatchPayload,
} from '@repo/lib/gentic/wm';
import { sendEmail } from '@/lib/email';

export type SendHitlReviewerEmailsInput = {
  tenantId: string;
  instanceId: string;
  stepId: string;
  definitionKey?: string;
  definitionVersion?: string;
  resumeToken: string;
  hitlExpiresAt?: string;
  stepConfig?: Record<string, unknown>;
  task?: { instructions?: string; details?: unknown };
  inputPayloadJson?: Record<string, unknown>;
  publicBaseUrl: string;
};

export type SendHitlReviewerEmailsResult =
  | { ok: true; sentTo: string[] }
  | { ok: false; code: string; message: string };

/**
 * **`askable.hitl_send_reviewer_email`** — sends approve/deny mail to **`stepConfig.hitl.reviewers`**.
 */
export async function sendHitlReviewerEmails(
  input: SendHitlReviewerEmailsInput,
): Promise<SendHitlReviewerEmailsResult> {
  const parsed = resolveHitlStepConfigForDispatch({
    stepConfig: input.stepConfig,
    task: input.task,
    inputPayloadJson: input.inputPayloadJson,
  });
  if ('error' in parsed) {
    return { ok: false, code: 'invalid_hitl_config', message: parsed.error };
  }

  const urls = buildHitlResolveUrls({
    publicBaseUrl: input.publicBaseUrl,
    tenantId: input.tenantId,
    instanceId: input.instanceId,
    stepId: input.stepId,
    resumeToken: input.resumeToken,
  });

  const requestTitle =
    parsed.requestTitle?.trim() ||
    parsed.emailSubject?.trim() ||
    'Workflow approval required';

  const content = {
    requestTitle,
    summary: parsed.summary,
    detailHtml: parsed.detailHtml,
    approvalDraft: parsed.approvalDraft,
    definitionKey: input.definitionKey,
    definitionVersion: input.definitionVersion,
    instanceId: input.instanceId,
    stepId: input.stepId,
    expiresAt: input.hitlExpiresAt,
  };

  const subject =
    parsed.emailSubject?.trim() || `[Approval required] ${requestTitle}`;

  const html = buildHitlApprovalEmailHtml(urls, content);
  const text = buildHitlApprovalEmailText(urls, content);

  try {
    await sendEmail({
      to: parsed.reviewers,
      subject,
      html,
      text,
    });
    return { ok: true, sentTo: parsed.reviewers };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { ok: false, code: 'email_send_failed', message };
  }
}

export type ResolveWmHitlInput = {
  tenantId: string;
  instanceId: string;
  stepId: string;
  resumeToken: string;
  approved: boolean;
  workflowManagerBaseUrl: string;
  workflowManagerBearer?: string;
};

export type ResolveWmHitlResult =
  | { ok: true; status: number }
  | { ok: false; code: string; message: string; status?: number };

/**
 * **`askable.hitl_resolve_approval`** — posts **`HITL_RESOLVED`** to Workflow Manager.
 */
export async function resolveWmHitl(input: ResolveWmHitlInput): Promise<ResolveWmHitlResult> {
  const base = input.workflowManagerBaseUrl.replace(/\/+$/, '');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'askable/wm-hitl-agent',
  };
  if (input.workflowManagerBearer?.trim()) {
    headers.Authorization = `Bearer ${input.workflowManagerBearer.trim()}`;
  }

  try {
    const res = await fetch(`${base}/api/v1/workflow-completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        tenantId: input.tenantId,
        instanceId: input.instanceId,
        type: 'HITL_RESOLVED',
        stepId: input.stepId,
        hitlApproved: input.approved,
        resumeToken: input.resumeToken,
        actorType: 'user',
        actorId: 'hitl-email-link',
        payloadJson: {
          source: 'askable-hitl-agent',
          approved: input.approved,
        },
      }),
    });

    if (!res.ok) {
      const t = await res.text();
      return {
        ok: false,
        code: 'wm_completion_failed',
        message: t.slice(0, 500),
        status: res.status,
      };
    }

    return { ok: true, status: res.status };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { ok: false, code: 'wm_unreachable', message };
  }
}

export function resolveAskablePublicBaseUrl(): string {
  return (
    process.env.ASKABLE_HITL_PUBLIC_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.LEAD_WORKFLOW_BASE_URL?.trim() ||
    'http://localhost:3000'
  ).replace(/\/+$/, '');
}

export function resolveWorkflowManagerClientConfig(): {
  baseUrl: string;
  bearer?: string;
} | null {
  const baseUrl =
    process.env.WORKFLOW_MANAGER_BASE_URL?.trim() ||
    process.env.ASKABLE_WORKFLOW_MANAGER_BASE_URL?.trim();
  if (!baseUrl) return null;
  const bearer =
    process.env.WORKFLOW_MANAGER_API_TOKEN?.trim() ||
    process.env.ASKABLE_WORKFLOW_MANAGER_BEARER?.trim();
  return { baseUrl, bearer };
}

/** Run HITL notify for a WM dispatch-shaped payload (worker or webhook). */
export async function runHitlAgentFromDispatch(
  dispatch: Pick<
    WorkflowDispatchPayload,
    | 'tenantId'
    | 'instanceId'
    | 'stepId'
    | 'definitionKey'
    | 'definitionVersion'
    | 'stepConfig'
    | 'task'
    | 'inputPayloadJson'
    | 'hitlResumeToken'
    | 'hitlExpiresAt'
  >,
): Promise<SendHitlReviewerEmailsResult> {
  const token = dispatch.hitlResumeToken?.trim();
  if (!token) {
    return {
      ok: false,
      code: 'missing_hitl_resume_token',
      message: 'Dispatch missing hitlResumeToken for human_approval step',
    };
  }
  return sendHitlReviewerEmails({
    tenantId: dispatch.tenantId,
    instanceId: dispatch.instanceId,
    stepId: dispatch.stepId,
    definitionKey: dispatch.definitionKey,
    definitionVersion: dispatch.definitionVersion,
    resumeToken: token,
    hitlExpiresAt: dispatch.hitlExpiresAt,
    stepConfig: dispatch.stepConfig,
    task: dispatch.task,
    inputPayloadJson: dispatch.inputPayloadJson,
    publicBaseUrl: resolveAskablePublicBaseUrl(),
  });
}
