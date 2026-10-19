export type PlatformProvisionResult = {
  dryRun: boolean;
  tenantId: string;
  schemaName: string;
  accessToken: string;
  baseUrl: string;
};

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

/** Mint a gpt_* platform token for the generated app tenant/schema. */
export async function provisionPlatformTenant(input: {
  slug: string;
  schemaName: string;
  ownerUserId: string;
  dryRun: boolean;
}): Promise<PlatformProvisionResult> {
  const baseUrl = (readEnv('GENTIC_PLATFORM_BASE_URL') || 'http://localhost:3000').replace(/\/$/, '');
  const secret = readEnv('PLATFORM_PROVISION_SECRET');

  if (input.dryRun || !secret) {
    return {
      dryRun: true,
      tenantId: input.slug,
      schemaName: input.schemaName,
      accessToken: `gpt_dryrun_${input.slug.replace(/-/g, '')}`,
      baseUrl,
    };
  }

  const response = await fetch(`${baseUrl}/api/platform/tenants`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      label: input.slug,
      tenantId: input.slug,
      pgSchema: input.schemaName,
      services: ['login', 'db', 'memory', 'agent', 'workflow', 'knowledge'],
      ownerUserId: input.ownerUserId,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Platform provision failed (${response.status}): ${text.slice(0, 400)}`);
  }

  const body = (await response.json()) as {
    accessToken?: string;
    tenant?: { tenantId: string; schemaName: string };
  };

  if (!body.accessToken || !body.tenant) {
    throw new Error('Platform provision response missing accessToken/tenant');
  }

  return {
    dryRun: false,
    tenantId: body.tenant.tenantId,
    schemaName: body.tenant.schemaName,
    accessToken: body.accessToken,
    baseUrl,
  };
}

export function buildCloudAgentEnv(input: {
  slug: string;
  schemaName: string;
  accessToken: string;
  baseUrl: string;
  /** When true (Build app / implement), forward Studio DB URLs for Prisma migrate. */
  includeDatabaseUrls?: boolean;
}): Record<string, string> {
  const env: Record<string, string> = {
    NEXT_PUBLIC_APP_TENANT_ID: input.slug,
    STARTER_PG_SCHEMA: input.schemaName,
    STARTER_DB_MODE: 'platform',
    GENTIC_PLATFORM_BASE_URL: input.baseUrl,
    GENTIC_PLATFORM_ACCESS_TOKEN: input.accessToken,
  };

  if (input.includeDatabaseUrls) {
    const databaseUrl = readEnv('DATABASE_URL');
    if (databaseUrl) {
      env.DATABASE_URL = databaseUrl;
      env.DIRECT_URL = readEnv('DIRECT_URL') || databaseUrl;
    }
  }

  return env;
}
