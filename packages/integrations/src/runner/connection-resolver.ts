/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/runner/connection-resolver
 *
 * Explicit connectionId resolution with fail-closed ambiguity (§1.7, §11).
 */

import type { PrismaClient } from '@repo/database/client';
import { IntegrationConnectionStatus } from '@repo/database/client';

import type { IntegrationOpAccess } from './contracts.js';
import {
  resolveEffectiveFieldMap,
  resolveEffectiveWriteAllowlist,
} from '../profile/resolve-effective-field-map.js';
import {
  IntegrationConnectionAmbiguousError,
  IntegrationConnectionRequiredError,
  IntegrationConnectorVersionMismatchError,
  IntegrationProfileHashMismatchError,
  IntegrationProfileNotFoundError,
  IntegrationVendorNotAllowedError,
} from './errors.js';

export interface ResolvedIntegrationRunScope {
  connectionId: string;
  vendor: string;
  secretResourceName: string;
  secretVersion: string;
  profileContentHash: string;
  connectorVersion: string;
  effectiveFieldMap: Record<string, string>;
  effectiveFilters?: Record<string, unknown>;
  writeAllowlist?: string[];
}

export interface ResolveRunScopeInput {
  tenantId: string;
  opId: string;
  access: IntegrationOpAccess;
  connectionId?: string;
  profileContentHash: string;
  connectorVersion?: string;
}

/**
 * Resolves tenant connection + profile op row for a run envelope.
 */
export class IntegrationConnectionResolver {

  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Loads connection, profile header, and op config; validates hash and vendor.
   *
   * @param input - Run envelope fields from WM / tool args.
   *
   * Invariants:
   *
   * - Fails closed when multiple active connections match and `connectionId`
   *   is omitted.
   * - Rejects stale `profileContentHash` vs persisted profile (§3.3).
   */
  async resolveRunScope(
    input: ResolveRunScopeInput,
  ): Promise<ResolvedIntegrationRunScope> {

    const connectionId = await this.resolveConnectionId(input);
    const connection = await this.prisma.integrationConnection.findFirst({
      where: {
        id: connectionId,
        tenantId: input.tenantId,
        status: IntegrationConnectionStatus.ACTIVE,
      },
      include: {
        profile: {
          include: {
            opConfigs: {
              where: { opId: input.opId },
              take: 1,
            },
          },
        },
      },
    });
    if (!connection?.profile) {
      throw new IntegrationProfileNotFoundError(connectionId, input.opId);
    }
    const vendor = connection.vendor;
    if (!input.access.allowedVendors.includes(vendor)) {
      throw new IntegrationVendorNotAllowedError(vendor, input.opId);
    }
    const profile = connection.profile;
    if (profile.profileContentHash !== input.profileContentHash) {
      throw new IntegrationProfileHashMismatchError(connectionId);
    }
    if (input.connectorVersion &&
      profile.connectorVersion !== input.connectorVersion) {
      throw new IntegrationConnectorVersionMismatchError(
        profile.connectorVersion,
        input.connectorVersion,
      );
    }
    const opConfig = profile.opConfigs[0];
    if (!opConfig) {
      throw new IntegrationProfileNotFoundError(connectionId, input.opId);
    }
    const profileFieldMap =
      opConfig.fieldMap && typeof opConfig.fieldMap === `object`
        ? (opConfig.fieldMap as Record<string, unknown>)
        : {};
    const profileFilters =
      opConfig.filters && typeof opConfig.filters === `object`
        ? (opConfig.filters as Record<string, unknown>)
        : undefined;
    return {
      connectionId: connection.id,
      vendor,
      secretResourceName: connection.secretResourceName,
      secretVersion: connection.secretVersion,
      profileContentHash: profile.profileContentHash,
      connectorVersion: profile.connectorVersion,
      effectiveFieldMap: resolveEffectiveFieldMap(
        vendor,
        input.opId,
        profileFieldMap,
      ),
      effectiveFilters: profileFilters,
      writeAllowlist: resolveEffectiveWriteAllowlist(
        input.opId,
        opConfig.writeAllowlist,
      ),
    };

  }

  private async resolveConnectionId(
    input: ResolveRunScopeInput,
  ): Promise<string> {

    if (input.connectionId) {
      return input.connectionId;
    }
    const matches = await this.prisma.integrationConnection.findMany({
      where: {
        tenantId: input.tenantId,
        status: IntegrationConnectionStatus.ACTIVE,
        vendor: { in: [...input.access.allowedVendors] },
      },
      select: { id: true },
    });
    if (matches.length === 1) {
      return matches[0].id;
    }
    if (matches.length === 0) {
      throw new IntegrationConnectionRequiredError(input.opId);
    }
    throw new IntegrationConnectionAmbiguousError(
      input.opId,
      matches.length,
    );

  }

}
