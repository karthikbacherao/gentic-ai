import { tenantIdToSchemaName, validateTenantId } from './tenant-id';
import { STARTER_TENANT_ID } from '@/lib/constants';

export type DbMode = 'memory' | 'prisma' | 'platform';

export type DbConfig = {
  mode: DbMode;
  databaseUrl?: string;
  directUrl?: string;
  schemaName: string;
  appTenantId: string;
};

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

export function getAppTenantId(): string {
  return readEnv('NEXT_PUBLIC_APP_TENANT_ID') || STARTER_TENANT_ID;
}

export function getConfiguredSchemaName(): string {
  return readEnv('STARTER_PG_SCHEMA') || tenantIdToSchemaName(getAppTenantId());
}

export function getDbMode(): DbMode {
  const explicit = readEnv('STARTER_DB_MODE');
  if (explicit === 'memory' || explicit === 'prisma' || explicit === 'platform') {
    return explicit;
  }
  if (readEnv('GENTIC_PLATFORM_ACCESS_TOKEN') && readEnv('GENTIC_PLATFORM_BASE_URL')) {
    return 'platform';
  }
  return readEnv('DATABASE_URL') ? 'prisma' : 'memory';
}

export function getDbConfig(): DbConfig {
  const appTenantId = getAppTenantId();
  const schemaName = getConfiguredSchemaName();
  const databaseUrl = readEnv('DATABASE_URL');
  const directUrl = readEnv('DIRECT_URL') || databaseUrl;

  return {
    mode: getDbMode(),
    databaseUrl,
    directUrl,
    schemaName,
    appTenantId,
  };
}

/** Fail closed if the app tenant would occupy another product's schema. */
export function assertAppTenantConfig(): void {
  const config = getDbConfig();
  const result = validateTenantId(config.appTenantId, { expectedSchemaName: config.schemaName });
  if (result.ok === false) {
    throw new Error(`Invalid app tenant/schema configuration: ${result.error}`);
  }
}
