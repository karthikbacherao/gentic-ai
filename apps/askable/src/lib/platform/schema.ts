/** Postgres schemas and tenant ids reserved across Gentic products. */
export const RESERVED_POSTGRES_SCHEMAS = [
  'information_schema',
  'pg_catalog',
  'pg_toast',
  'pg_temp',
  'prisma',
  '_prisma_migrations',
] as const;

export const RESERVED_APP_TENANT_IDS = [
  'askable',
  'dashboard',
  'gentic',
  'gentic-dashboard',
  'gentic-global-config',
  'genticglobalconfig',
  'workflow-manager',
  'agent-mem',
  'knowledge-source',
  'onboarding-agent',
] as const;

const TENANT_ID_PATTERN = /^[a-z][a-z0-9-]{1,62}$/;

export type PlatformScopeValidationOk = {
  ok: true;
  tenantId: string;
  schemaName: string;
};

export type PlatformScopeValidationError = {
  ok: false;
  code: 'invalid_format' | 'reserved' | 'schema_conflict' | 'schema_mismatch' | 'askable_schema';
  error: string;
};

export type PlatformScopeValidationResult = PlatformScopeValidationOk | PlatformScopeValidationError;

/** Map a tenant id to a Postgres schema identifier (`gentic-starter` → `gentic_starter`). */
export function tenantIdToSchemaName(tenantId: string): string {
  return tenantId.trim().toLowerCase().replace(/-/g, '_');
}

export function isAskableWorkspaceTenantId(tenantId: string): boolean {
  return tenantId.trim().toLowerCase().startsWith('askable-');
}

/** Default Postgres schema for a platform tenant. Askable workspaces use shared `public`. */
export function defaultSchemaForTenant(tenantId: string): string {
  if (isAskableWorkspaceTenantId(tenantId)) {
    return 'public';
  }
  return tenantIdToSchemaName(tenantId);
}

function isReservedProductTenantId(tenantId: string): boolean {
  const normalized = tenantId.trim().toLowerCase();
  return (RESERVED_APP_TENANT_IDS as readonly string[]).includes(normalized);
}

function isReservedDedicatedSchema(schemaName: string): boolean {
  const normalized = schemaName.trim().toLowerCase();
  if ((RESERVED_POSTGRES_SCHEMAS as readonly string[]).includes(normalized)) {
    return true;
  }
  return (RESERVED_APP_TENANT_IDS as readonly string[]).some(
    (id) => tenantIdToSchemaName(id) === normalized,
  );
}

/**
 * Validate tenant + Postgres schema pair for platform API scoping.
 * Askable `askable-*` tenants must use `public`; product tenants use a dedicated schema.
 */
export function validatePlatformScope(tenantId: string, schemaName: string): PlatformScopeValidationResult {
  const normalizedTenantId = tenantId.trim().toLowerCase();
  const normalizedSchema = schemaName.trim().toLowerCase();

  if (!TENANT_ID_PATTERN.test(normalizedTenantId)) {
    return {
      ok: false,
      code: 'invalid_format',
      error: 'tenantId must be 2–63 chars, start with a letter, and use only lowercase letters, digits, and hyphens',
    };
  }

  if (isReservedProductTenantId(normalizedTenantId)) {
    return {
      ok: false,
      code: 'reserved',
      error: `tenantId "${normalizedTenantId}" conflicts with a reserved Gentic product identity`,
    };
  }

  if (isAskableWorkspaceTenantId(normalizedTenantId)) {
    if (normalizedSchema !== 'public') {
      return {
        ok: false,
        code: 'askable_schema',
        error: 'Askable workspace tenants must use pg schema "public"',
      };
    }
    return { ok: true, tenantId: normalizedTenantId, schemaName: normalizedSchema };
  }

  const expectedSchema = tenantIdToSchemaName(normalizedTenantId);
  if (normalizedSchema !== expectedSchema) {
    return {
      ok: false,
      code: 'schema_mismatch',
      error: `tenantId "${normalizedTenantId}" requires pg schema "${expectedSchema}"`,
    };
  }

  if (normalizedSchema.length > 63 || isReservedDedicatedSchema(normalizedSchema)) {
    return {
      ok: false,
      code: 'schema_conflict',
      error: `pg schema "${normalizedSchema}" is reserved or used by another Gentic app`,
    };
  }

  return { ok: true, tenantId: normalizedTenantId, schemaName: normalizedSchema };
}
