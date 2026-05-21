/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/skills/tool-dispatcher
 *
 * Agent-runtime tool dispatch → IntegrationRunner (Design Spec §11).
 */

import type { PrismaClient } from '@repo/database/client';

import type { IntegrationRunner } from '../runner/integration-runner.js';
import { IntegrationOpNotRegisteredError } from '../runner/errors.js';
import { resolveConnectionContext } from './connection-context.js';
import {
  getOpAccessForTool,
  pickConnectionId,
  resolveIntegrationToolBinding,
} from './tool-registry.js';
import type {
  IntegrationToolDispatchRequest,
  IntegrationToolDispatchResult,
} from './types.js';

export class IntegrationUnknownToolError extends Error {
  readonly code = `INTEGRATION_UNKNOWN_TOOL`;

  constructor(toolName: string) {
    super(`Unknown integration tool "${toolName}"`);
    this.name = `IntegrationUnknownToolError`;
  }
}

/**
 * Maps SkillsRegistry `toolCall` invocations to `runner.executeRun`.
 */
export class IntegrationToolDispatcher {

  constructor(
    private readonly prisma: PrismaClient,
    private readonly runner: IntegrationRunner,
  ) {}

  /**
   * Dispatches one tool call with explicit or unambiguous `connectionId`.
   *
   * @param request - Agent-runtime / WM envelope.
   */
  async dispatch(
    request: IntegrationToolDispatchRequest,
  ): Promise<IntegrationToolDispatchResult> {

    const binding = resolveIntegrationToolBinding(request.toolName);
    if (!binding) {
      throw new IntegrationUnknownToolError(request.toolName);
    }

    const access = getOpAccessForTool(binding.opId);
    if (!access) {
      throw new IntegrationOpNotRegisteredError(binding.opId);
    }

    if (!this.runner.registry.has(binding.opId)) {
      throw new IntegrationOpNotRegisteredError(binding.opId);
    }

    const explicitConnectionId =
      request.connectionId?.trim() ||
      pickConnectionId(request.args);

    const connectionCtx = await resolveConnectionContext(
      this.prisma,
      request.tenantId,
      binding.opId,
      access,
      explicitConnectionId,
    );

    const input = binding.mapArgs(request.args, connectionCtx);
    const tier =
      request.capabilityTier ?? binding.defaultCapabilityTier;

    const result = await this.runner.executeRun({
      tenantId: request.tenantId,
      opId: binding.opId,
      connectionId: connectionCtx.connectionId,
      profileContentHash: connectionCtx.profileContentHash,
      connectorVersion: connectionCtx.connectorVersion,
      input,
      capabilityTier: tier,
      correlationId: request.correlationId,
      wmInstanceId: request.wmInstanceId,
      wmStepId: request.wmStepId,
    });

    return {
      toolName: request.toolName,
      opId: binding.opId,
      connectionId: connectionCtx.connectionId,
      profileContentHash: connectionCtx.profileContentHash,
      connectorVersion: connectionCtx.connectorVersion,
      result,
    };

  }

}
