import prisma from '@repo/database';
import { slugifyAgentBaseId } from '@/lib/admin/agent-id';
import {
  ensureKnowledgeWmDefinitionsForTenant,
  type WmDefinitionRegistrationResult,
} from '@/lib/admin/knowledge-wm-registration';

export type TenantListItem = {
  id: string;
  /** Domain hostname for side-menu display when known. */
  domain: string;
  label: string;
  subtitle?: string;
  isActive: boolean;
  isPersonalDefault: boolean;
  agentCount: number;
};

export function tenantIdFromSiteUrl(siteRootUrl: string): string {
  const hostname = new URL(siteRootUrl).hostname.trim().toLowerCase();
  if (!hostname) {
    throw new Error('Website URL must include a hostname');
  }
  return hostname;
}

function domainFromCanonicalUrl(canonicalUrl: string | null | undefined): string | null {
  if (!canonicalUrl?.trim()) return null;
  try {
    return new URL(canonicalUrl).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function looksLikeDomainTenant(tenantId: string): boolean {
  return tenantId.includes('.') && !tenantId.startsWith('askable-');
}

export function personalDefaultTenantId(userId: string): string {
  return `askable-${userId}`;
}

export function isPersonalDefaultTenant(tenantId: string, userId: string): boolean {
  return tenantId === personalDefaultTenantId(userId);
}

/** Prefer brand slug, else agent base slug (strip optional 5-letter suffix). */
export function deriveOperatorTenantId(input: {
  brandName?: string;
  agentName: string;
  agentId: string;
}): string {
  const fromBrand = slugifyAgentBaseId(input.brandName ?? '');
  if (fromBrand) return fromBrand;

  const suffixMatch = input.agentId.match(/^(.+)-[a-z]{5}$/);
  if (suffixMatch?.[1]) return suffixMatch[1];

  return slugifyAgentBaseId(input.agentName) || input.agentId;
}

export async function resolveActiveTenantForEmail(
  email: string,
  userId: string,
): Promise<{ tenantId: string; role: string }> {
  const userRole = await prisma.askbUserRole.findFirst({
    where: { email, isActive: true },
    orderBy: { updatedAt: 'desc' },
  });

  if (userRole) {
    return { tenantId: userRole.tenantId, role: userRole.role };
  }

  const tenantId = personalDefaultTenantId(userId);
  const existingPersonalRole = await prisma.askbUserRole.findUnique({
    where: { email_tenantId: { email, tenantId } },
  });
  await prisma.askbUserRole.upsert({
    where: { email_tenantId: { email, tenantId } },
    update: { isActive: true, role: 'admin' },
    create: { email, tenantId, role: 'admin', isActive: true },
  });

  if (!existingPersonalRole) {
    await ensureKnowledgeWmDefinitionsForTenant(tenantId);
  }

  return { tenantId, role: 'admin' };
}

export async function listUserTenants(email: string, userId: string): Promise<TenantListItem[]> {
  const roles = await prisma.askbUserRole.findMany({
    where: { email },
    orderBy: [{ isActive: 'desc' }, { updatedAt: 'desc' }],
  });

  const activeRole = roles.find((r) => r.isActive);
  const tenantIds = new Set<string>(roles.map((r) => r.tenantId));

  const agentGroups = await prisma.askbAgent.groupBy({
    by: ['tenantId'],
    where: { userId },
    _count: { _all: true },
  });
  for (const group of agentGroups) {
    tenantIds.add(group.tenantId);
  }

  const personalId = personalDefaultTenantId(userId);
  if (!tenantIds.has(personalId)) {
    tenantIds.add(personalId);
  }

  const bindings = await prisma.askbSourceBinding.findMany({
    where: { tenantId: { in: Array.from(tenantIds) }, status: 'active' },
    select: { tenantId: true, canonicalUrl: true },
    orderBy: { updatedAt: 'desc' },
  });

  const domainByTenant = new Map<string, string>();
  for (const binding of bindings) {
    if (!binding.tenantId || domainByTenant.has(binding.tenantId)) continue;
    const domain = domainFromCanonicalUrl(binding.canonicalUrl);
    if (domain) domainByTenant.set(binding.tenantId, domain);
  }

  const agentCountByTenant = new Map(agentGroups.map((g) => [g.tenantId, g._count._all]));

  return Array.from(tenantIds)
    .sort((a, b) => a.localeCompare(b))
    .map((id) => {
      const isPersonal = id === personalId;
      const agentCount = agentCountByTenant.get(id) ?? 0;
      const domain =
        domainByTenant.get(id) ??
        (looksLikeDomainTenant(id) ? id : null) ??
        id;
      const label = domainByTenant.get(id) ?? (looksLikeDomainTenant(id) ? id : 'Personal workspace');
      return {
        id,
        domain,
        label,
        subtitle: isPersonal && !domainByTenant.get(id) && !looksLikeDomainTenant(id)
          ? 'Add a website to get started'
          : agentCount > 0
            ? `${agentCount} agent${agentCount === 1 ? '' : 's'}`
            : 'Tenant workspace',
        isActive: activeRole?.tenantId === id,
        isPersonalDefault: isPersonal,
        agentCount,
      };
    });
}

export async function addTenantFromSiteUrl(input: {
  email: string;
  userId: string;
  siteRootUrl: string;
}): Promise<{
  tenantId: string;
  domain: string;
  siteRootUrl: string;
  wmRegistration?: WmDefinitionRegistrationResult;
}> {
  const tenantId = tenantIdFromSiteUrl(input.siteRootUrl);
  const { wmRegistration } = await setActiveTenantForUser(input.email, input.userId, tenantId);
  return { tenantId, domain: tenantId, siteRootUrl: input.siteRootUrl, wmRegistration };
}

export async function setActiveTenantForUser(
  email: string,
  userId: string,
  tenantId: string,
): Promise<{ tenantId: string; role: string; wmRegistration?: WmDefinitionRegistrationResult }> {
  const normalized = tenantId.trim();
  if (!normalized) {
    throw new Error('tenantId is required');
  }

  const existingRole = await prisma.askbUserRole.findUnique({
    where: { email_tenantId: { email, tenantId: normalized } },
  });

  await prisma.askbUserRole.updateMany({
    where: { email },
    data: { isActive: false },
  });

  const role = await prisma.askbUserRole.upsert({
    where: { email_tenantId: { email, tenantId: normalized } },
    update: { isActive: true, role: 'admin' },
    create: {
      email,
      tenantId: normalized,
      role: 'admin',
      isActive: true,
    },
  });

  let wmRegistration: WmDefinitionRegistrationResult | undefined;
  if (!existingRole) {
    wmRegistration = await ensureKnowledgeWmDefinitionsForTenant(normalized);
  }

  return { tenantId: role.tenantId, role: role.role, wmRegistration };
}

/**
 * On first agent creation, promote personal default tenant to a human-readable operator tenant.
 */
export async function maybePromoteTenantForFirstAgent(input: {
  email: string;
  userId: string;
  currentTenantId: string;
  brandName?: string;
  agentName: string;
  agentId: string;
}): Promise<{
  tenantId: string;
  promoted: boolean;
  wmRegistration?: WmDefinitionRegistrationResult;
}> {
  const agentCount = await prisma.askbAgent.count({
    where: { userId: input.userId },
  });
  if (agentCount > 0 || !isPersonalDefaultTenant(input.currentTenantId, input.userId)) {
    return { tenantId: input.currentTenantId, promoted: false };
  }

  const latestBinding = await prisma.askbSourceBinding.findFirst({
    where: { tenantId: input.currentTenantId, userId: input.userId, status: 'active' },
    orderBy: { updatedAt: 'desc' },
    select: { canonicalUrl: true },
  });
  const domainTenant = domainFromCanonicalUrl(latestBinding?.canonicalUrl);
  if (domainTenant) {
    const { wmRegistration } = await setActiveTenantForUser(
      input.email,
      input.userId,
      domainTenant,
    );
    return { tenantId: domainTenant, promoted: true, wmRegistration };
  }

  const nextTenantId = deriveOperatorTenantId({
    brandName: input.brandName,
    agentName: input.agentName,
    agentId: input.agentId,
  });

  if (!nextTenantId || nextTenantId === input.currentTenantId) {
    return { tenantId: input.currentTenantId, promoted: false };
  }

  const { wmRegistration } = await setActiveTenantForUser(
    input.email,
    input.userId,
    nextTenantId,
  );
  return { tenantId: nextTenantId, promoted: true, wmRegistration };
}
