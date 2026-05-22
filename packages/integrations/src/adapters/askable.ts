/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * @module integrations/adapters/askable
 *
 * Askable internal telephony adapter (H27).
 */

import type { PhoneCallTriggerInput } from '../ops/phone/call-trigger.js';
import type { PhoneTranscriptionAcceptInput } from '../ops/phone/transcription-accept.js';
import type { IntegrationRunContext } from '../runner/contracts.js';
import type { Phase1AdapterHandlers } from './contracts.js';
import {
  optionalFilterString,
  readProfileFilters,
} from './profile-filters.js';
import { readJsonBody } from './outbound-fetch.js';
import {
  resolveAskableIntegrationBaseUrl,
  resolveIntegrationWorkerSecret,
} from './askable-telephony-env.js';
import { createStubVendorHandlers } from './stub-vendor.js';

const VENDOR_ASKABLE = `askable`;

/**
 * Askable telephony handlers; CRM/email/calendar ops stubbed.
 */
export function createAskableHandlers(): Phase1AdapterHandlers {

  const stub = createStubVendorHandlers(VENDOR_ASKABLE);
  return {
    ...stub,
    triggerCallRaw: triggerAskableCallRaw,
    acceptTranscriptionRaw: acceptAskableTranscriptionRaw,
  };

}

async function askableInternalPost(
  ctx: IntegrationRunContext,
  path: string,
  body: Record<string, unknown>,
): Promise<Response> {

  const workerSecret = resolveIntegrationWorkerSecret();
  if (!workerSecret) {
    throw new Error(
      `INTEGRATION_WORKER_CRON_SECRET is required for Askable telephony adapter`,
    );
  }

  const url = `${resolveAskableIntegrationBaseUrl()}${path}`;
  return ctx.http.fetch({
    tenantId: ctx.tenantId,
    connectionId: ctx.connectionId,
    opId: ctx.opId,
    vendor: VENDOR_ASKABLE,
    method: `POST`,
    url,
    headers: {
      Authorization: `Bearer ${workerSecret}`,
      'Content-Type': `application/json`,
    },
    body: JSON.stringify(body),
    idempotent: false,
  });

}

/**
 * Triggers outbound call via Askable internal Exotel route.
 */
async function triggerAskableCallRaw(
  ctx: IntegrationRunContext<PhoneCallTriggerInput>,
  input: PhoneCallTriggerInput,
): Promise<{ callId: string; status: string; correlationId?: string }> {

  const authHeaders = await ctx.credentials.getAuthHeaders();
  const connectionToken = authHeaders.Authorization?.replace(/^Bearer\s+/i, ``);
  if (
    !connectionToken ||
    connectionToken !== input.tenantToken.trim()
  ) {
    throw new Error(
      `tenantToken does not match the active Askable telephony connection`,
    );
  }

  const filters = readProfileFilters(ctx.binding);
  const agentId =
    optionalFilterString(filters, `defaultAgentId`) ??
    `askable-demo-telephony`;

  const response = await askableInternalPost(
    ctx,
    `/api/internal/integrations/telephony/outbound-call`,
    {
      tenantId: ctx.tenantId,
      connectionId: ctx.connectionId,
      toE164: input.toE164,
      correlationId: input.correlationId,
      agentId,
      profileContentHash: ctx.binding.profileContentHash,
    },
  );

  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `Askable outbound call failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }

  const call = body.call as { Sid?: string; Status?: string } | undefined;
  const callId =
    (typeof call?.Sid === `string` && call.Sid) ||
    (typeof body.callId === `string` && body.callId) ||
    `pending`;
  return {
    callId,
    status:
      (typeof call?.Status === `string` && call.Status) ||
      (typeof body.status === `string` && body.status) ||
      `initiated`,
    correlationId: input.correlationId,
  };

}

/**
 * Accepts transcription payload and persists MANUAL changelog fact.
 */
async function acceptAskableTranscriptionRaw(
  ctx: IntegrationRunContext<PhoneTranscriptionAcceptInput>,
  input: PhoneTranscriptionAcceptInput,
): Promise<{ callId: string; accepted: boolean }> {

  const authHeaders = await ctx.credentials.getAuthHeaders();
  const connectionToken = authHeaders.Authorization?.replace(/^Bearer\s+/i, ``);
  if (
    !connectionToken ||
    connectionToken !== input.tenantToken.trim()
  ) {
    throw new Error(
      `tenantToken does not match the active Askable telephony connection`,
    );
  }

  const response = await askableInternalPost(
    ctx,
    `/api/internal/integrations/telephony/accept-transcription`,
    {
      tenantId: ctx.tenantId,
      connectionId: ctx.connectionId,
      callId: input.callId,
      transcriptSummary: input.transcriptSummary,
      transcriptRef: input.transcriptRef,
      disposition: input.disposition,
      profileContentHash: ctx.binding.profileContentHash,
    },
  );

  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `Askable transcription accept failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }

  return {
    callId: input.callId,
    accepted: body.accepted !== false,
  };

}
