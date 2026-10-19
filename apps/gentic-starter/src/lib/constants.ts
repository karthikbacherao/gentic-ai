/**
 * Default tenancy for the starter app. Per-user tenants use `gentic-{userId}`.
 * For global configuration later, use a descriptive tenantId such as genticGlobalConfig.
 */
export const STARTER_TENANT_ID = 'gentic-starter' as const;

export const STARTER_APP_PRODUCT = 'gentic-starter' as const;

export const STARTER_DEFAULT_ROLE = 'admin' as const;

export const APP_VERSION = '0.2.0' as const;

export function starterTenantIdForUser(userId: string): string {
  return `gentic-${userId}`;
}

export function isStarterTenantId(tenantId: string): boolean {
  return tenantId === STARTER_TENANT_ID || tenantId.startsWith('gentic-');
}

export function resolveDemoTenantId(): string {
  return process.env.NEXT_PUBLIC_APP_TENANT_ID?.trim() || STARTER_TENANT_ID;
}

export function resolveDemoUserId(): string {
  return process.env.NEXT_PUBLIC_DEMO_USER_ID?.trim() || 'starter-demo-user';
}

export function resolveDemoUserEmail(): string {
  return process.env.NEXT_PUBLIC_DEMO_USER_EMAIL?.trim() || 'demo@gentic.in';
}

export function resolveDemoUserName(): string {
  return process.env.NEXT_PUBLIC_DEMO_USER_NAME?.trim() || 'Starter Demo';
}
