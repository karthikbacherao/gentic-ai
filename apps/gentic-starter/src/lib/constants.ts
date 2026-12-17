/**
 * Default tenancy for the starter app. Per-user tenants use `gentic-{userId}`.
 * For global configuration later, use a descriptive tenantId such as genticGlobalConfig.
 */
export const STARTER_TENANT_ID = 'gentic-starter' as const;

export const STARTER_APP_PRODUCT = 'gentic-starter' as const;

export const STARTER_DEFAULT_ROLE = 'admin' as const;

export const APP_VERSION = '0.2.0' as const;

/** Local-only demo defaults — override via env for any shared/deployed environment. */
export const DEMO_USER_EMAIL_DEFAULT = 'demo@example.com' as const;
export const DEMO_USER_PASSWORD_DEFAULT = 'demo-password' as const;
export const DEMO_USER_ID_DEFAULT = 'starter-demo-user' as const;
export const DEMO_USER_NAME_DEFAULT = 'Starter Demo' as const;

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
  return process.env.NEXT_PUBLIC_DEMO_USER_ID?.trim() || DEMO_USER_ID_DEFAULT;
}

export function resolveDemoUserEmail(): string {
  return process.env.NEXT_PUBLIC_DEMO_USER_EMAIL?.trim() || DEMO_USER_EMAIL_DEFAULT;
}

export function resolveDemoUserName(): string {
  return process.env.NEXT_PUBLIC_DEMO_USER_NAME?.trim() || DEMO_USER_NAME_DEFAULT;
}

export function resolveDemoUserPassword(): string {
  return process.env.STARTER_DEMO_PASSWORD?.trim() || DEMO_USER_PASSWORD_DEFAULT;
}

/** Login-page hint built from current env (never hardcode credentials in CMS). */
export function formatDemoLoginHint(): string {
  return `Demo: tenant ${resolveDemoTenantId()}, ${resolveDemoUserEmail()}, password from STARTER_DEMO_PASSWORD (default in .env.example).`;
}
