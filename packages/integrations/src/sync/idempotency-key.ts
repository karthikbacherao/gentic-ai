/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/sync/idempotency-key
 */

import { createHash } from 'node:crypto';

export type PullIdempotencyInput = {
  tenantId: string;
  connectionId: string;
  opId: string;
  profileContentHash: string;
  connectorVersion: string;
  dedupeKeyTemplate?: string | null;
  /** Optional WM tick bucket (e.g. ISO hour) for scheduler idempotency. */
  tickBucket?: string;
};

/**
 * Builds a stable idempotency key for pull jobs (§10).
 *
 * @param input - Profile header + optional template from `dedupeKeyTemplate`.
 */
export function buildPullSyncIdempotencyKey(
  input: PullIdempotencyInput,
): string {

  if (input.dedupeKeyTemplate?.trim()) {
    return applyTemplate(input.dedupeKeyTemplate, input);
  }

  const base = [
    input.opId,
    input.tenantId,
    input.connectionId,
    input.profileContentHash,
    input.connectorVersion,
    input.tickBucket ?? ``,
  ].join(`:`);
  const digest = createHash(`sha256`).update(base).digest(`hex`).slice(0, 32);
  return `pull:${digest}`;

}

function applyTemplate(
  template: string,
  input: PullIdempotencyInput,
): string {

  return template
    .replace(/\{tenantId\}/g, input.tenantId)
    .replace(/\{connectionId\}/g, input.connectionId)
    .replace(/\{opId\}/g, input.opId)
    .replace(/\{profileContentHash\}/g, input.profileContentHash)
    .replace(/\{connectorVersion\}/g, input.connectorVersion)
    .replace(/\{tickBucket\}/g, input.tickBucket ?? ``);

}
