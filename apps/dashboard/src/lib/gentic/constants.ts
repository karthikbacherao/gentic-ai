/** Shared legacy seed tenant id (demo data only). Per-user tenants use `gentic-{userId}`. */
export const LEGACY_GENTIC_TENANT_ID = 'gentic' as const;

/** @deprecated Use genticTenantIdForUser — interim alias for seed/scripts */
export const GENTIC_TENANT_ID = LEGACY_GENTIC_TENANT_ID;

export const GENTIC_TENANT_LABEL = 'Gentic' as const;

export const GENTIC_APP_PRODUCT = 'gentic-dashboard' as const;

export const ASKABLE_APP_PRODUCT = 'askable' as const;

/** Default role for new Gentic Dashboard users (team RBAC expands in later phases). */
export const GENTIC_DEFAULT_ROLE = 'admin' as const;

export function genticTenantIdForUser(userId: string): string {
  return `gentic-${userId}`;
}

export function isGenticTenantId(tenantId: string): boolean {
  return tenantId === LEGACY_GENTIC_TENANT_ID || tenantId.startsWith('gentic-');
}

export function isAskableTenantId(tenantId: string): boolean {
  return tenantId.startsWith('askable-');
}
