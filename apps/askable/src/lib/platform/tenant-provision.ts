import {
  ensureTenantRecord,
  isAskableTenantId,
  mintAskableTenantId,
  personalDefaultTenantId,
} from '@/lib/admin/tenant-registry';
import { defaultSchemaForTenant, validatePlatformScope } from './schema';
import { askableTenantWorkspace } from '@/cms/askable-dashboard';
import { createPlatformAccessToken } from './access-token';
import type {
  PlatformService,
  PlatformTenantRecord,
  ProvisionTenantInput,
  ProvisionTenantResult,
} from './types';
import { PLATFORM_SERVICES } from './types';

function normalizeServices(services: string[]): PlatformService[] {
  const allowed = new Set<string>(PLATFORM_SERVICES);
  const normalized = services
    .map((service) => service.trim().toLowerCase())
    .filter((service): service is PlatformService => allowed.has(service));
  if (normalized.length === 0) {
    throw new Error('At least one valid platform service is required');
  }
  return [...new Set(normalized)];
}

export async function provisionPlatformTenant(
  input: ProvisionTenantInput,
): Promise<ProvisionTenantResult> {
  const services = normalizeServices(input.services);
  const tenantId = input.tenantId?.trim() || mintAskableTenantId();
  const schemaName = input.pgSchema?.trim() || defaultSchemaForTenant(tenantId);
  const scopeValidation = validatePlatformScope(tenantId, schemaName);
  if (scopeValidation.ok === false) {
    throw new Error(scopeValidation.error);
  }

  const label = input.label?.trim() || askableTenantWorkspace.defaultLabel;

  if (isAskableTenantId(tenantId)) {
    await ensureTenantRecord(tenantId, input.ownerUserId, {
      label,
      domain: input.domain ?? null,
      siteRootUrl: input.siteRootUrl ?? null,
    });
  }

  const tenant: PlatformTenantRecord = {
    tenantId: scopeValidation.tenantId,
    schemaName: scopeValidation.schemaName,
    ownerUserId: input.ownerUserId,
    label,
    services,
    createdAt: new Date().toISOString(),
  };

  const { accessToken, expiresAt } = createPlatformAccessToken({
    tenantId: tenant.tenantId,
    schemaName: tenant.schemaName,
    userId: input.ownerUserId,
    email: input.ownerEmail,
    role: 'admin',
    services,
  });

  return { tenant, accessToken, expiresAt };
}

export function defaultTenantIdForUser(userId: string): string {
  return personalDefaultTenantId(userId);
}
