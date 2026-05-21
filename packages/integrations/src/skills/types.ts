/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/skills/types
 *
 * SkillsRegistry → runner dispatch contracts (Design Spec §11).
 */

import type { CapabilityTier } from '../runner/contracts.js';

export type IntegrationToolDispatchRequest = {
  tenantId: string;
  toolName: string;
  args: Record<string, unknown>;
  connectionId?: string;
  correlationId?: string;
  wmInstanceId?: string;
  wmStepId?: string;
  capabilityTier?: CapabilityTier;
};

export type IntegrationToolDispatchResult = {
  toolName: string;
  opId: string;
  connectionId: string;
  profileContentHash: string;
  connectorVersion: string;
  result: unknown;
};

export type ResolvedConnectionContext = {
  connectionId: string;
  vendor: string;
  profileContentHash: string;
  connectorVersion: string;
};

export type IntegrationToolBinding = {
  toolName: string;
  opId: string;
  defaultCapabilityTier: CapabilityTier;
  mapArgs: (
    args: Record<string, unknown>,
    ctx: ResolvedConnectionContext,
  ) => unknown;
};
