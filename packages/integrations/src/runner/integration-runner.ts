/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/runner/integration-runner
 *
 * L5 runner: registry, hydration, audit, and action metrics (Sec.6, Sec.9, Sec.11).
 */

import type { PrismaClient } from '@repo/database/client';

import { resolveAdapterRecord } from '../adapters/router.js';
import type { IntegrationConnectionCredentialsService } from '../credentials/connection-credentials.js';
import { resolveIntegrationAuthHeaders } from '../credentials/resolve-auth-headers.js';
import type { IntegrationOutboundClient } from '../outbound/integration-outbound-client.js';
import { IntegrationOutboundError } from '../outbound/errors.js';
import type { IntegrationErrorClass } from '../outbound/errors.js';
import type { IntegrationMetricsCollector } from '../outbound/metrics.js';
import { noopIntegrationMetricsCollector } from '../outbound/metrics.js';

import {
  IntegrationConnectionResolver,
  type ResolvedIntegrationRunScope,
} from './connection-resolver.js';
import type {
  AdapterBinding,
  IntegrationAuditEmitter,
  IntegrationOperation,
  IntegrationRunContext,
  IntegrationRunRequest,
} from './contracts.js';
import { DEFAULT_RUN_CAPABILITY_TIER } from './contracts.js';
import { IntegrationCapabilityTierExceededError } from './errors.js';
import { IntegrationRunnerRegistry } from './registry.js';


type RunOutcome = `success` | `failure`;

interface FinishRunParams {
  request: IntegrationRunRequest;
  scope: Pick<ResolvedIntegrationRunScope, `connectionId` | `vendor`>;
  tier: number;
  startedAt: number;
  outcome: RunOutcome;
  err?: unknown;
}

interface OutboundErrorFields {
  httpStatus?: number;
  vendorErrorCode?: string;
  errorClass?: IntegrationErrorClass;
}

export interface IntegrationRunnerDeps {
  prisma: PrismaClient;
  connectionCredentials: IntegrationConnectionCredentialsService;
  outbound: IntegrationOutboundClient;
  audit: IntegrationAuditEmitter;
  metrics?: IntegrationMetricsCollector;
  registry?: IntegrationRunnerRegistry;
  connectionResolver?: IntegrationConnectionResolver;
}

/**
 * Maps outbound failures to audit-safe fields (Sec.8.1, Sec.9.1).
 *
 * @param err - Caught error from `run(ctx)` or L6.
 */
function mapOutboundErrorFields(err: unknown): OutboundErrorFields {
  if (!(err instanceof IntegrationOutboundError)) {
    return {};
  }
  return {
    httpStatus: err.httpStatus,
    vendorErrorCode: err.vendorErrorCode,
    errorClass: err.errorClass,
  };
}

/**
 * Builds the L5 binding snapshot passed into operation handlers.
 *
 * @param scope - Resolved connection + profile op row.
 * @param tenantId - Tenant boundary for the run.
 *
 * Invariants:
 *
 * - Secret bytes are not embedded; only opaque `secretRef` handles.
 */
function buildAdapterBinding(
  scope: ResolvedIntegrationRunScope,
  tenantId: string,
): AdapterBinding {
  return {
    tenantId,
    connectionId: scope.connectionId,
    vendor: scope.vendor,
    secretRef: {
      secretResourceName: scope.secretResourceName,
      secretVersion: scope.secretVersion,
    },
    effectiveFieldMap: scope.effectiveFieldMap,
    effectiveFilters: scope.effectiveFilters,
    writeAllowlist: scope.writeAllowlist,
    profileContentHash: scope.profileContentHash,
    connectorVersion: scope.connectorVersion,
  };
}

/**
 * Worker-hosted integration runner (Design Spec Sec.14).
 *
 * Invariants:
 *
 * - Operations register by stable `opId`; unknown ids fail at `require`.
 * - Every `executeRun` emits exactly one audit boundary + run metric row.
 */
export class IntegrationRunner {

  readonly registry: IntegrationRunnerRegistry;
  private readonly connectionCredentials: IntegrationConnectionCredentialsService;
  private readonly outbound: IntegrationOutboundClient;
  private readonly audit: IntegrationAuditEmitter;
  private readonly metrics: IntegrationMetricsCollector;
  private readonly connectionResolver: IntegrationConnectionResolver;

  /**
   * Wires credentials, outbound HTTP, audit, and optional registry overrides.
   *
   * @param deps - Worker stack dependencies (prisma required for resolver).
   *
   * Invariants:
   *
   * - Uses an empty registry when none is supplied; ops register before runs.
   */
  constructor(deps: IntegrationRunnerDeps) {

    this.connectionCredentials = deps.connectionCredentials;
    this.outbound = deps.outbound;
    this.audit = deps.audit;
    this.metrics = deps.metrics ?? noopIntegrationMetricsCollector;
    this.registry = deps.registry ?? new IntegrationRunnerRegistry();
    this.connectionResolver =
      deps.connectionResolver ??
      new IntegrationConnectionResolver(deps.prisma);

  }

  /**
   * Registers an operation module on the runner registry.
   *
   * @param operation - Phase 1 op export (`opId`, `access`, `run`).
   */
  register(operation: IntegrationOperation): void {
    this.registry.register(operation);
  }

  /**
   * Executes one registered operation with hydration, tier check, and audit.
   *
   * @param request - WM / tool envelope (explicit `connectionId` when needed).
   * @returns Operation result from `run(ctx)`.
   *
   * Invariants:
   *
   * - Default capability tier is L2 unless caller supplies a lower tier.
   * - Re-throws operation errors after persisting failure audit (Sec.9).
   * - Emits one audit row and action metrics per invocation (Sec.9.2).
   */
  async executeRun<TResult = unknown>(
    request: IntegrationRunRequest,
  ): Promise<TResult> {

    const operation = this.registry.require(request.opId);
    const tier = request.capabilityTier ?? DEFAULT_RUN_CAPABILITY_TIER;
    if (tier > operation.access.maxCapabilityTier) {
      throw new IntegrationCapabilityTierExceededError(
        request.opId,
        tier,
        operation.access.maxCapabilityTier,
      );
    }

    // L5 hydration: connection, profile hash, vendor allowlist (Sec.11.1 steps 3-5).
    const scope = await this.connectionResolver.resolveRunScope({
      tenantId: request.tenantId,
      opId: request.opId,
      access: operation.access,
      connectionId: request.connectionId,
      profileContentHash: request.profileContentHash,
      connectorVersion: request.connectorVersion,
    });

    const startedAt = Date.now();
    try {
      const ctx = this.buildRunContext(request, scope, tier, operation);
      const result = await operation.run(ctx);
      await this.finishRun({
        request,
        scope,
        tier,
        startedAt,
        outcome: `success`,
      });
      return result as TResult;
    } catch (err) {
      // Failure path still audits so WM / compliance queries see the attempt.
      await this.finishRun({
        request,
        scope,
        tier,
        startedAt,
        outcome: `failure`,
        err,
      });
      throw err;
    }

  }

  /**
   * Assembles `IntegrationRunContext` for a single hydrated run scope.
   *
   * @param request - Caller envelope (input, correlation ids).
   * @param scope - Resolved connection + profile op config.
   * @param tier - Evaluated B7.3 tier for this invocation.
   * @param operation - Registered op (for `opId` on context).
   */
  private buildRunContext(
    request: IntegrationRunRequest,
    scope: ResolvedIntegrationRunScope,
    tier: number,
    operation: IntegrationOperation,
  ): IntegrationRunContext {

    return {
      opId: operation.opId,
      tenantId: request.tenantId,
      connectionId: scope.connectionId,
      capabilityTier: tier,
      binding: buildAdapterBinding(scope, request.tenantId),
      input: request.input,
      credentials: this.buildRunCredentials(
        scope.connectionId,
        request.tenantId,
      ),
      http: this.outbound,
      audit: this.audit,
      adapters: resolveAdapterRecord(scope.vendor),
    };

  }

  /**
   * Lazily resolves auth headers once per run batch (Sec.6.1).
   *
   * @param connectionId - Active integration connection.
   * @param tenantId - Tenant scope for credential lookup.
   *
   * Invariants:
   *
   * - Plaintext secret material exists only inside `getAuthHeaders` closure RAM.
   * - Phase 1 Bearer shape; JSON secrets (e.g. Salesforce) are parsed per vendor.
   */
  private buildRunCredentials(
    connectionId: string,
    tenantId: string,
  ) {

    let headers: Record<string, string> | undefined;
    return {
      getAuthHeaders: async (): Promise<Record<string, string>> => {
        if (!headers) {
          const secret =
            await this.connectionCredentials.resolveActiveConnectionSecret(
              connectionId,
              tenantId,
            );
          headers = resolveIntegrationAuthHeaders(
            secret.vendor,
            secret.secretPlaintext,
          );
        }
        return headers;
      },
    };

  }

  /**
   * Persists audit + action metrics for one run boundary (Sec.9, Sec.9.2).
   *
   * @param params - Run envelope, scope vendor, timing, and optional error.
   *
   * Invariants:
   *
   * - Never includes secret plaintext or full vendor response bodies in audit.
   */
  private async finishRun(params: FinishRunParams): Promise<void> {

    const latencyMs = Date.now() - params.startedAt;
    const outboundFields = mapOutboundErrorFields(params.err);
    await this.audit.emitRunBoundary({
      tenantId: params.request.tenantId,
      connectionId: params.scope.connectionId,
      opId: params.request.opId,
      capabilityTier: params.tier,
      outcome: params.outcome,
      latencyMs,
      correlationId: params.request.correlationId,
      wmInstanceId: params.request.wmInstanceId,
      wmStepId: params.request.wmStepId,
      changelogBatchId: params.request.changelogBatchId,
      recordCount:
        params.outcome === `success`
          ? params.request.recordCount
          : undefined,
      ...outboundFields,
    });
    this.metrics.recordRunComplete({
      tenantId: params.request.tenantId,
      connectionId: params.scope.connectionId,
      opId: params.request.opId,
      vendor: params.scope.vendor,
      capabilityTier: params.tier,
      outcome: params.outcome,
      durationMs: latencyMs,
    });

  }

}
