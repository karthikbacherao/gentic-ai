/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/adapters/outbound-fetch
 *
 * Authenticated vendor HTTP via L6 `IntegrationOutboundClient`.
 */

import type { MutatingRetryPolicy } from '../contracts/mutating-retry-policy.js';
import type { IntegrationRunContext } from '../runner/contracts.js';

const HEADER_CONTENT_TYPE_JSON = `application/json`;

export interface AuthenticatedOutboundInit {
  method: string;
  url: string;
  body?: string;
  headers?: Record<string, string>;
  mutatingRetryPolicy?: MutatingRetryPolicy;
}

/**
 * Performs one vendor HTTP call with resolved auth headers (§6.1).
 *
 * @param ctx - Hydrated run context.
 * @param init - Request parameters for L6.
 *
 * Invariants:
 *
 * - All adapter vendor I/O must use this helper (or equivalent) — no raw
 *   `fetch` in adapter modules.
 */
export async function authenticatedOutboundFetch(
  ctx: IntegrationRunContext,
  init: AuthenticatedOutboundInit,
): Promise<Response> {

  const authHeaders = await ctx.credentials.getAuthHeaders();
  const headers: Record<string, string> = {
    ...authHeaders,
    ...init.headers,
  };
  if (init.body && !headers[`Content-Type`]) {
    headers[`Content-Type`] = HEADER_CONTENT_TYPE_JSON;
  }
  return ctx.http.fetch({
    tenantId: ctx.tenantId,
    connectionId: ctx.connectionId,
    opId: ctx.opId,
    vendor: ctx.binding.vendor,
    method: init.method,
    url: init.url,
    headers,
    body: init.body,
    idempotent: init.method.toUpperCase() === `GET`,
    mutatingRetryPolicy: init.mutatingRetryPolicy,
  });

}

/**
 * Parses JSON body or returns empty object on non-JSON responses.
 *
 * @param response - Completed vendor response.
 */
export async function readJsonBody(
  response: Response,
): Promise<Record<string, unknown>> {

  const text = await response.text();
  if (!text.trim()) {
    return {};
  }
  return JSON.parse(text) as Record<string, unknown>;

}
