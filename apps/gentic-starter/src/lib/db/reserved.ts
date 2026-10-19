/**
 * Postgres schemas and tenant ids that this app must never claim.
 * Isolates Gentic Starter from other apps on a shared database.
 */
export const RESERVED_POSTGRES_SCHEMAS = [
  'public',
  'information_schema',
  'pg_catalog',
  'pg_toast',
  'pg_temp',
  'prisma',
  '_prisma_migrations',
] as const;

/** Other Gentic products that may already occupy a schema or tenant namespace. */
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

export const RESERVED_TENANT_IDS = [
  ...RESERVED_POSTGRES_SCHEMAS,
  ...RESERVED_APP_TENANT_IDS,
] as const;
