/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/profile/validate-profile-save
 */

import { z } from 'zod';

import {
  crmContactsReadFieldMapSchema,
  crmContactsReadOperation,
} from '../ops/crm/contacts-read.js';
import {
  crmContactsUpdateWriteAllowlistSchema,
  crmContactsUpdateOperation,
} from '../ops/crm/contacts-update.js';
import { PHASE1_OPERATION_IDS, PHASE1_OPERATIONS } from '../ops/index.js';
import { computeProfileContentHash } from './compute-profile-content-hash.js';
import { IntegrationProfileValidationError } from './errors.js';
import type { ProfileSaveInput, ProfileSaveResult } from './types.js';

const phase1OpIdSet = new Set<string>(PHASE1_OPERATION_IDS);

const filtersSchema = z.record(z.unknown()).optional();

/**
 * Validates profile payload against Phase 1 op schemas and returns hash.
 *
 * @param vendor - Connection vendor for allowlist checks.
 * @param input - Admin profile save body.
 */
export function validateAndHashProfileSave(
  vendor: string,
  input: ProfileSaveInput,
): ProfileSaveResult {

  if (!input.connectorVersion?.trim()) {
    throw new IntegrationProfileValidationError(
      `connectorVersion is required`,
    );
  }

  const seenOps = new Set<string>();
  for (const op of input.opConfigs) {
    if (!phase1OpIdSet.has(op.opId)) {
      throw new IntegrationProfileValidationError(
        `Unknown opId "${op.opId}" for Phase 1`,
      );
    }
    if (seenOps.has(op.opId)) {
      throw new IntegrationProfileValidationError(
        `Duplicate opId "${op.opId}" in profile`,
      );
    }
    seenOps.add(op.opId);

    assertVendorAllowedForOp(vendor, op.opId);

    if (op.opId === crmContactsReadOperation.opId) {
      const parsed = crmContactsReadFieldMapSchema.safeParse(
        op.fieldMap ?? {},
      );
      if (!parsed.success) {
        throw new IntegrationProfileValidationError(
          `crm.contacts.read fieldMap: ${parsed.error.message}`,
        );
      }
    }

    if (op.opId === crmContactsUpdateOperation.opId) {
      const allowlist = crmContactsUpdateWriteAllowlistSchema.safeParse(
        op.writeAllowlist ?? [],
      );
      if (!allowlist.success) {
        throw new IntegrationProfileValidationError(
          `crm.contacts.update writeAllowlist: ${allowlist.error.message}`,
        );
      }
    }

    if (op.filters !== undefined && op.filters !== null) {
      const parsedFilters = filtersSchema.safeParse(op.filters);
      if (!parsedFilters.success) {
        throw new IntegrationProfileValidationError(
          `filters for ${op.opId}: ${parsedFilters.error.message}`,
        );
      }
    }
  }

  const profileContentHash = computeProfileContentHash(input);
  return {
    profileContentHash,
    connectorVersion: input.connectorVersion,
  };

}

function assertVendorAllowedForOp(vendor: string, opId: string): void {

  const op = PHASE1_OPERATION_IDS.includes(opId as never)
    ? getOperationAccess(opId)
    : null;
  if (!op) {
    return;
  }
  if (!op.allowedVendors.includes(vendor)) {
    throw new IntegrationProfileValidationError(
      `Vendor "${vendor}" is not allowed for op "${opId}"`,
    );
  }

}

function getOperationAccess(
  opId: string,
): { allowedVendors: readonly string[] } {

  const found = PHASE1_OPERATIONS.find((op) => op.opId === opId);
  if (!found) {
    throw new IntegrationProfileValidationError(`Missing op access for ${opId}`);
  }
  return found.access;

}
