import { RESERVED_APP_TENANT_IDS, RESERVED_POSTGRES_SCHEMAS, RESERVED_TENANT_IDS } from './reserved';

const TENANT_ID_PATTERN = /^[a-z][a-z0-9-]{1,62}$/;

export type TenantValidationOk = {
  ok: true;
  tenantId: string;
  schemaName: string;
};

export type TenantValidationError = {
  ok: false;
  code: 'invalid_format' | 'reserved' | 'schema_conflict' | 'schema_mismatch';
  error: string;
};

export type TenantValidationResult = TenantValidationOk | TenantValidationError;

/** Map a tenant id to a Postgres schema identifier (`gentic-starter` → `gentic_starter`). */
export function tenantIdToSchemaName(tenantId: string): string {
  return tenantId.trim().toLowerCase().replace(/-/g, '_');
}

export function isReservedTenantId(tenantId: string): boolean {
  const normalized = tenantId.trim().toLowerCase();
  return (RESERVED_TENANT_IDS as readonly string[]).includes(normalized);
}

export function isReservedSchemaName(schemaName: string): boolean {
  const normalized = schemaName.trim().toLowerCase();
  if ((RESERVED_POSTGRES_SCHEMAS as readonly string[]).includes(normalized)) {
    return true;
  }
  return (RESERVED_APP_TENANT_IDS as readonly string[]).some(
    (id) => tenantIdToSchemaName(id) === normalized,
  );
}

/**
 * Validate a tenant id for logins and data access.
 * Also rejects ids whose mapped Postgres schema would collide with other apps.
 */
export function validateTenantId(
  tenantId: string,
  options?: { expectedSchemaName?: string },
): TenantValidationResult {
  const normalized = tenantId.trim().toLowerCase();

  if (!TENANT_ID_PATTERN.test(normalized)) {
    return {
      ok: false,
      code: 'invalid_format',
      error: 'tenantId must be 2–63 chars, start with a letter, and use only lowercase letters, digits, and hyphens',
    };
  }

  if (isReservedTenantId(normalized)) {
    return {
      ok: false,
      code: 'reserved',
      error: `tenantId "${normalized}" conflicts with a reserved or other-app identity`,
    };
  }

  const schemaName = tenantIdToSchemaName(normalized);
  if (schemaName.length > 63 || isReservedSchemaName(schemaName)) {
    return {
      ok: false,
      code: 'schema_conflict',
      error: `tenantId maps to Postgres schema "${schemaName}" which is reserved or used by another app`,
    };
  }

  if (options?.expectedSchemaName && schemaName !== options.expectedSchemaName) {
    return {
      ok: false,
      code: 'schema_mismatch',
      error: `tenantId maps to schema "${schemaName}" but this app is configured for "${options.expectedSchemaName}"`,
    };
  }

  return { ok: true, tenantId: normalized, schemaName };
}
