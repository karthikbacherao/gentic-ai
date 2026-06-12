import { randomBytes } from 'node:crypto';
import prisma from '@repo/database';
import { askableTenantWorkspace } from '@/cms/askable-dashboard';

export type TenantRecord = {
  tenantId: string;
  ownerUserId: string;
  label: string;
  domain: string | null;
  siteRootUrl: string | null;
};

export function isAskableTenantId(tenantId: string): boolean {
  return tenantId.startsWith('askable-');
}

/** Mint a new unique askable-* workspace id (not the personal default). */
export function mintAskableTenantId(): string {
  const suffix = randomBytes(12).toString('hex');
  return `askable-${suffix}`;
}

export function personalDefaultTenantId(userId: string): string {
  return `askable-${userId}`;
}

export function domainFromSiteUrl(siteRootUrl: string): string {
  const hostname = new URL(siteRootUrl).hostname.trim().toLowerCase();
  if (!hostname) {
    throw new Error('Website URL must include a hostname');
  }
  return hostname;
}

export async function ensureTenantRecord(
  tenantId: string,
  ownerUserId: string,
  input?: { label?: string; domain?: string | null; siteRootUrl?: string | null },
): Promise<TenantRecord> {
  const row = await prisma.askbTenant.upsert({
    where: { tenantId },
    create: {
      tenantId,
      ownerUserId,
      label: input?.label ?? askableTenantWorkspace.defaultLabel,
      domain: input?.domain ?? null,
      siteRootUrl: input?.siteRootUrl ?? null,
    },
    update: {
      ...(input?.label !== undefined ? { label: input.label } : {}),
      ...(input?.domain !== undefined ? { domain: input.domain } : {}),
      ...(input?.siteRootUrl !== undefined ? { siteRootUrl: input.siteRootUrl } : {}),
    },
  });

  return {
    tenantId: row.tenantId,
    ownerUserId: row.ownerUserId,
    label: row.label,
    domain: row.domain,
    siteRootUrl: row.siteRootUrl,
  };
}

export async function assertUserMayAccessTenant(
  tenantId: string,
  userId: string,
  email: string,
): Promise<void> {
  const role = await prisma.askbUserRole.findUnique({
    where: { email_tenantId: { email, tenantId } },
  });
  if (role) {
    return;
  }

  const tenant = await prisma.askbTenant.findUnique({ where: { tenantId } });
  if (tenant?.ownerUserId === userId) {
    return;
  }

  if (!tenant && isAskableTenantId(tenantId) && tenantId === personalDefaultTenantId(userId)) {
    return;
  }

  throw new Error('You do not have access to this workspace');
}

export function tenantDisplayLabel(record: TenantRecord): string {
  if (record.domain) {
    return record.domain;
  }
  return record.label || askableTenantWorkspace.defaultLabel;
}

export function tenantDisplaySubtitle(record: TenantRecord, agentCount: number): string {
  if (record.domain) {
    return askableTenantWorkspace.workspaceSubtitle;
  }
  if (agentCount > 0) {
    return `${agentCount} agent${agentCount === 1 ? '' : 's'}`;
  }
  return askableTenantWorkspace.addWebsiteHint;
}
