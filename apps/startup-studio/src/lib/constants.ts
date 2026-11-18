export const APP_TENANT_ID = 'gentic-startup-studio' as const;
export const APP_PG_SCHEMA = 'gentic_startup_studio' as const;
export const APP_PRODUCT = 'startup-studio' as const;
export const APP_VERSION = '0.1.0' as const;
export const APP_DEFAULT_ROLE = 'founder' as const;

export const SESSION_STORAGE_KEY = 'launchos_session_id' as const;

export const DASHBOARD_STAGE_IDS = [
  'founder_fit',
  'ideation',
  'market_research',
  'validation',
  'hypothesis',
  'pretotyping',
  'mvp',
  'mvp_launch',
] as const;

export type DashboardStageId = (typeof DASHBOARD_STAGE_IDS)[number];

export function resolveAppTenantId(): string {
  return process.env.NEXT_PUBLIC_APP_TENANT_ID?.trim() || APP_TENANT_ID;
}

export function resolveDemoTenantId(): string {
  return resolveAppTenantId();
}

export function resolveDemoUserEmail(): string {
  return process.env.NEXT_PUBLIC_DEMO_USER_EMAIL?.trim() || 'demo@gentic.in';
}

export function resolveDemoUserId(): string {
  return process.env.STARTUP_STUDIO_DEMO_USER_ID?.trim() || 'launchos-demo-user';
}

export function resolveDemoUserName(): string {
  return process.env.STARTUP_STUDIO_DEMO_USER_NAME?.trim() || 'LaunchOS Demo Founder';
}

export function resolveDemoPassword(): string {
  return process.env.STARTUP_STUDIO_DEMO_PASSWORD?.trim() || 'demo-password-15234';
}
