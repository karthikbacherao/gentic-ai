import { getAppTenantId, getConfiguredSchemaName } from '@/lib/db/config';

export type PlatformConfig = {
  baseUrl: string;
  accessToken: string;
  tenantId: string;
  schemaName: string;
};

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

export function isPlatformMode(): boolean {
  return Boolean(readEnv('GENTIC_PLATFORM_ACCESS_TOKEN') && readEnv('GENTIC_PLATFORM_BASE_URL'));
}

export function getPlatformConfig(): PlatformConfig {
  const baseUrl = readEnv('GENTIC_PLATFORM_BASE_URL');
  const accessToken = readEnv('GENTIC_PLATFORM_ACCESS_TOKEN');
  if (!baseUrl || !accessToken) {
    throw new Error('GENTIC_PLATFORM_BASE_URL and GENTIC_PLATFORM_ACCESS_TOKEN are required in platform mode');
  }

  return {
    baseUrl: baseUrl.replace(/\/$/, ''),
    accessToken,
    tenantId: getAppTenantId(),
    schemaName: getConfiguredSchemaName(),
  };
}
