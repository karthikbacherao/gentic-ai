/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/runner/contracts
 *
 * Runner registry contracts (Design Spec §6, §11).
 */

import type { IntegrationSecretRef } from '../credentials/types.js';
import type { IntegrationOutboundClient } from '../outbound/integration-outbound-client.js';
import type { IntegrationErrorClass } from '../outbound/errors.js';

/** B7.3 capability tier ceiling for an operation (1–4). */
export type CapabilityTier = 1 | 2 | 3 | 4;

export const DEFAULT_RUN_CAPABILITY_TIER: CapabilityTier = 2;

export interface IntegrationOpAccess {
  /** Maximum B7.3 tier this op permits at runtime. */
  maxCapabilityTier: CapabilityTier;
  /** Vendor strings that may satisfy this op (e.g. hubspot, salesforce). */
  allowedVendors: readonly string[];
}

/** L5 binding passed into `run(ctx)` (Design Spec §2.3). */
export interface AdapterBinding {
  tenantId: string;
  connectionId: string;
  vendor: string;
  secretRef: IntegrationSecretRef;
  effectiveFieldMap: Record<string, string>;
  /** Per-op profile `filters` (sender email, event type id, etc.). */
  effectiveFilters?: Record<string, unknown>;
  writeAllowlist?: string[];
  profileContentHash: string;
  connectorVersion: string;
}

export interface IntegrationAuditBoundaryInput {
  tenantId: string;
  connectionId: string;
  opId: string;
  capabilityTier: number;
  outcome: `success` | `failure`;
  latencyMs: number;
  correlationId?: string;
  wmInstanceId?: string;
  wmStepId?: string;
  httpStatus?: number;
  vendorErrorCode?: string;
  errorClass?: IntegrationErrorClass;
  recordCount?: number;
  changelogBatchId?: string;
}

/**
 * Append-only audit sink invoked by the runner wrapper (§9).
 */
export interface IntegrationAuditEmitter {
  emitRunBoundary(input: IntegrationAuditBoundaryInput): Promise<void>;
}

export interface IntegrationRunCredentials {
  getAuthHeaders(): Promise<Record<string, string>>;
}

/**
 * Context assembled by L5 and passed to operation `run` handlers.
 */
export interface IntegrationRunContext<TInput = unknown> {
  opId: string;
  tenantId: string;
  connectionId: string;
  capabilityTier: number;
  binding: AdapterBinding;
  input: TInput;
  credentials: IntegrationRunCredentials;
  http: IntegrationOutboundClient;
  audit: IntegrationAuditEmitter;
  /** Vendor adapters wired by router (H7); empty until adapters land. */
  adapters: Record<string, unknown>;
}

export interface IntegrationRunRequest<TInput = unknown> {
  tenantId: string;
  opId: string;
  input: TInput;
  profileContentHash: string;
  capabilityTier?: number;
  connectionId?: string;
  connectorVersion?: string;
  correlationId?: string;
  wmInstanceId?: string;
  wmStepId?: string;
  /** Links audit + changelog rows for one pull batch (§3.5). */
  changelogBatchId?: string;
  /** When set, persisted on success audit boundary (§9). */
  recordCount?: number;
}

export interface IntegrationOperation<
  TInput = unknown,
  TResult = unknown,
> {
  opId: string;
  access: IntegrationOpAccess;
  run(ctx: IntegrationRunContext<TInput>): Promise<TResult>;
}
