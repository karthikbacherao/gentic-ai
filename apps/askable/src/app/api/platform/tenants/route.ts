import { NextRequest } from 'next/server';
import { z } from 'zod';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import {
  platformError,
  platformOk,
  provisionPlatformTenant,
  readProvisionSecret,
  PLATFORM_SERVICES,
} from '@/lib/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const provisionSchema = z.object({
  label: z.string().trim().min(1).max(120).optional(),
  services: z.array(z.enum(PLATFORM_SERVICES)).min(1),
  ownerUserId: z.string().trim().min(1).optional(),
  ownerEmail: z.string().email().optional(),
  siteRootUrl: z.string().url().optional(),
  domain: z.string().trim().min(1).optional(),
  tenantId: z.string().trim().min(2).max(63).optional(),
  pgSchema: z.string().trim().min(1).max(63).optional(),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return platformError(400, 'invalid_json', 'Request body must be JSON');
  }

  const parsed = provisionSchema.safeParse(body);
  if (!parsed.success) {
    return platformError(400, 'validation_error', parsed.error.issues[0]?.message || 'Invalid body');
  }

  const session = await resolveAdminSession(request);
  const machineProvision = readProvisionSecret(request);

  if (!session && !machineProvision) {
    return platformError(
      401,
      'unauthorized',
      'Admin session or PLATFORM_PROVISION_SECRET bearer token required',
    );
  }

  const ownerUserId = parsed.data.ownerUserId || session?.userId;
  if (!ownerUserId) {
    return platformError(400, 'validation_error', 'ownerUserId is required when using provision secret');
  }

  try {
    const result = await provisionPlatformTenant({
      label: parsed.data.label,
      services: parsed.data.services,
      ownerUserId,
      ownerEmail: parsed.data.ownerEmail || session?.email,
      siteRootUrl: parsed.data.siteRootUrl,
      domain: parsed.data.domain,
      tenantId: parsed.data.tenantId,
      pgSchema: parsed.data.pgSchema,
    });

    return platformOk(
      {
        tenant: result.tenant,
        accessToken: result.accessToken,
        expiresAt: result.expiresAt,
      },
      201,
    );
  } catch (error) {
    return platformError(
      400,
      'provision_failed',
      error instanceof Error ? error.message : 'Could not provision tenant',
    );
  }
}

export async function GET() {
  return platformOk({
    services: PLATFORM_SERVICES,
    scopeHeaders: ['X-Tenant-Id', 'X-PG-Schema'],
    description: 'POST to create a tenant with enabled platform services and receive an access token.',
  });
}
