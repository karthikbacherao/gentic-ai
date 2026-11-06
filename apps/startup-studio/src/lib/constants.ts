export const APP_TENANT_ID = 'gentic-startup-studio' as const;
export const APP_PG_SCHEMA = 'gentic_startup_studio' as const;
export const APP_PRODUCT = 'startup-studio' as const;
export const APP_VERSION = '0.1.0' as const;

export const SESSION_STORAGE_KEY = 'launchos_session_id' as const;

export function resolveAppTenantId(): string {
  return process.env.NEXT_PUBLIC_APP_TENANT_ID?.trim() || APP_TENANT_ID;
}
