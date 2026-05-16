import { hitlNotifyFieldsFromStepConfig } from '@repo/lib/gentic/wm';
import {
  getWorkflowManagerHitlNotifyIncludeResumeToken,
  getWorkflowManagerHitlNotifyWebhookBearer,
  getWorkflowManagerHitlNotifyWebhookUrl,
} from '@/lib/env';
import type { AdvanceAfterStepCompletedResult } from '@/lib/wm-orchestrate';
import { incrementWmHitlNotifyWebhookAttempt, incrementWmHitlNotifyWebhookFailure } from '@/lib/wm-metrics';

export type HitlRequestedNotifyPayload = {
  tenantId: string;
  instanceId: string;
  stepId: string;
  definitionKey: string;
  definitionVersion: string;
  correlationId?: string;
  hitlExpiresAt?: string;
  /** SHA-256 hex of resume token (durable); plaintext token is never sent here. */
  resumeTokenSha256?: string;
  /** Plaintext token when **`WORKFLOW_MANAGER_HITL_NOTIFY_INCLUDE_RESUME_TOKEN=1`** (trusted webhook only). */
  resumeToken?: string;
  reviewers?: string[];
  emailSubject?: string;
  requestTitle?: string;
  summary?: string;
};

/**
 * **W10** — Optional outbound **stub** for HITL: when **`WORKFLOW_MANAGER_HITL_NOTIFY_WEBHOOK_URL`** is set,
 * **`POST`**s a small JSON envelope (governed integration hook; not in-process email).
 * Failures are counted only; they do not fail the WM request that triggered HITL.
 */
export async function notifyHitlRequestedWebhook(payload: HitlRequestedNotifyPayload): Promise<void> {
  const url = getWorkflowManagerHitlNotifyWebhookUrl();
  if (!url) return;

  incrementWmHitlNotifyWebhookAttempt();
  const includePlainToken = getWorkflowManagerHitlNotifyIncludeResumeToken();
  const { resumeToken, ...rest } = payload;
  const body = JSON.stringify({
    event: 'hitl_requested',
    ...rest,
    ...(includePlainToken && resumeToken ? { resumeToken } : {}),
    resumePath:
      'POST /api/v1/workflow-completions with type HITL_RESOLVED, tenantId, instanceId, stepId, hitlApproved, resumeToken (or Bearer when configured).',
  });

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const bearer = getWorkflowManagerHitlNotifyWebhookBearer();
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }

  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 5000);
  try {
    const res = await fetch(url, { method: 'POST', headers, body, signal: ac.signal });
    if (!res.ok) {
      incrementWmHitlNotifyWebhookFailure();
    }
  } catch {
    incrementWmHitlNotifyWebhookFailure();
  } finally {
    clearTimeout(t);
  }
}

/**
 * When **`advanceAfterStepCompleted`** (or parallel-map join / HITL approve path) lands on **`human_approval`**,
 * fire the same optional webhook as the HTTP completion route (**W7** parity with Redis consumer).
 */
export function notifyHitlIfAwaitingFromAdvance(params: {
  tenantId: string;
  instanceId: string;
  definitionKey: string;
  definitionVersion: string;
  correlationId?: string;
  advance: AdvanceAfterStepCompletedResult | undefined;
  /** Compiled **`human_approval`** step (for reviewer list on webhook). */
  hitlStepConfig?: Record<string, unknown>;
}): void {
  const hitl = params.advance?.hitlAwaiting;
  if (!hitl?.resumeTokenSha256) return;
  void notifyHitlRequestedWebhook({
    tenantId: params.tenantId,
    instanceId: params.instanceId,
    stepId: hitl.stepId,
    definitionKey: params.definitionKey,
    definitionVersion: params.definitionVersion,
    correlationId: params.correlationId,
    hitlExpiresAt: hitl.expiresAt,
    resumeTokenSha256: hitl.resumeTokenSha256,
    resumeToken: hitl.resumeToken,
    ...hitlNotifyFieldsFromStepConfig(params.hitlStepConfig),
  });
}
