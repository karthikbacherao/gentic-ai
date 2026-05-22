/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/profile/resolve-effective-field-map
 *
 * Merges vendor default field maps with tenant profile overrides (§2.3, H14).
 */

import { CRM_CONTACTS_READ_OP_ID } from '../ops/crm/contacts-read.js';
import { crmContactsReadDefaultFieldMapByVendor } from '../ops/crm/contacts-read.js';
import {
  CRM_CONTACTS_UPDATE_OP_ID,
  crmContactsUpdateDefaultFieldMapByVendor,
  crmContactsUpdateDefaultWriteAllowlist,
} from '../ops/crm/contacts-update.js';
import { mergeFieldMap } from '../ops/shared/field-map.js';

/**
 * Resolves effective canonical → vendor field map for a run.
 *
 * @param vendor - Connection vendor.
 * @param opId - Phase 1 op id.
 * @param profileFieldMap - Raw profile `fieldMap` JSON.
 */
export function resolveEffectiveFieldMap(
  vendor: string,
  opId: string,
  profileFieldMap: Record<string, unknown>,
): Record<string, string> {

  let defaults: Record<string, string> = {};
  if (opId === CRM_CONTACTS_READ_OP_ID) {
    defaults = { ...(crmContactsReadDefaultFieldMapByVendor[vendor] ?? {}) };
  } else if (opId === CRM_CONTACTS_UPDATE_OP_ID) {
    defaults = { ...(crmContactsUpdateDefaultFieldMapByVendor[vendor] ?? {}) };
  }
  return mergeFieldMap(defaults, profileFieldMap);

}

/**
 * Resolves write allowlist for CRM update; uses op defaults when profile omits list.
 */
export function resolveEffectiveWriteAllowlist(
  opId: string,
  profileAllowlist: unknown,
): string[] | undefined {

  if (opId !== CRM_CONTACTS_UPDATE_OP_ID) {
    return undefined;
  }
  if (Array.isArray(profileAllowlist) && profileAllowlist.length > 0) {
    return profileAllowlist.filter(
      (entry): entry is string => typeof entry === `string`,
    );
  }
  return [...crmContactsUpdateDefaultWriteAllowlist];

}
