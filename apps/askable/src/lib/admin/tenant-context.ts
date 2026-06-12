import prisma from '@repo/database';
import {
  scheduleKnowledgeWmDefinitionsEnsure,
  type WmDefinitionRegistrationResult,
} from '@/lib/admin/knowledge-wm-registration';
import {
  assertUserMayAccessTenant,
  domainFromSiteUrl,
  ensureTenantRecord,
  isAskableTenantId,
  mintAskableTenantId,
  personalDefaultTenantId,
  tenantDisplayLabel,
  tenantDisplaySubtitle,
} from '@/lib/admin/tenant-registry';

export type TenantListItem = {
  id: string;
  /** Linked domain hostname when a website is configured. */
  domain: string | null;
  label: string;
  subtitle?: string;
  isActive: boolean;
  isPersonalDefault: boolean;
  agentCount: number;
};

export { personalDefaultTenantId, isAskableTenantId };

/** Eagerly create the default website collection so operator UIs see it immediately. */
export async function ensureWebsiteKnowledgeCollection(
  tenantId: string,
  userId: string,
): Promise<string> {
  const collection = await prisma.askbKnowledgeCollection.upsert({
    where: {
      tenantId_key: {
        tenantId,
        key: 'website',
      },
    },
    update: {
      userId,
      name: 'Website Sources',
      status: 'active',
      isDefault: true,
    },
    create: {
      tenantId,
      userId,
      key: 'website',
      name: 'Website Sources',
      status: 'active',
      isDefault: true,
      crawlMode: 'SITEMAP',
      maxPages: 500,
    },
    select: { id: true },
  });
  return collection.id;
}

export function isPersonalDefaultTenant(tenantId: string, userId: string): boolean {
  return tenantId === personalDefaultTenantId(userId);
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
    if (isAskableTenantId(userRole.tenantId)) {
      await ensureTenantRecord(userRole.tenantId, userId);
      return { tenantId: userRole.tenantId, role: userRole.role };
    }

    // Legacy domain-as-tenant ids: move the user back to their personal workspace.
    const personalId = personalDefaultTenantId(userId);
    await ensureTenantRecord(personalId, userId);
    await prisma.askbUserRole.updateMany({
      where: { email },
      data: { isActive: false },
    });
    await prisma.askbUserRole.upsert({
      where: { email_tenantId: { email, tenantId: personalId } },
      update: { isActive: true, role: 'admin' },
      create: { email, tenantId: personalId, role: 'admin', isActive: true },
    });
    return { tenantId: personalId, role: 'admin' };
  }

  const tenantId = personalDefaultTenantId(userId);

  await ensureTenantRecord(tenantId, userId);

  await prisma.askbUserRole.upsert({
    where: { email_tenantId: { email, tenantId } },
    update: { isActive: true, role: 'admin' },
    create: { email, tenantId, role: 'admin', isActive: true },
  });

  scheduleKnowledgeWmDefinitionsEnsure(tenantId);

  return { tenantId, role: 'admin' };
}

export async function listUserTenants(email: string, userId: string): Promise<TenantListItem[]> {
  const personalId = personalDefaultTenantId(userId);
  await ensureTenantRecord(personalId, userId);

  let roles = await prisma.askbUserRole.findMany({
    where: { email },
    orderBy: [{ isActive: 'desc' }, { updatedAt: 'desc' }],
  });

  if (!roles.some((role) => role.tenantId === personalId)) {
    await prisma.askbUserRole.upsert({
      where: { email_tenantId: { email, tenantId: personalId } },
      update: {},
      create: { email, tenantId: personalId, role: 'admin', isActive: false },
    });
    roles = await prisma.askbUserRole.findMany({
      where: { email },
      orderBy: [{ isActive: 'desc' }, { updatedAt: 'desc' }],
    });
  }

  const activeRole = roles.find((role) => role.isActive);
  const tenantIds = roles.map((role) => role.tenantId);

  const tenantRows = await prisma.askbTenant.findMany({
    where: { tenantId: { in: tenantIds } },
  });
  const tenantById = new Map(tenantRows.map((row) => [row.tenantId, row]));

  const agentGroups = await prisma.askbAgent.groupBy({
    by: ['tenantId'],
    where: { tenantId: { in: tenantIds } },
    _count: { _all: true },
  });
  const agentCountByTenant = new Map(agentGroups.map((group) => [group.tenantId, group._count._all]));

  return tenantIds
    .sort((a, b) => a.localeCompare(b))
    .map((id) => {
      const isPersonal = id === personalId;
      const row = tenantById.get(id);
      const record = {
        tenantId: id,
        ownerUserId: row?.ownerUserId ?? userId,
        label: row?.label ?? 'My Website',
        domain: row?.domain ?? null,
        siteRootUrl: row?.siteRootUrl ?? null,
      };
      const agentCount = agentCountByTenant.get(id) ?? 0;

      return {
        id,
        domain: record.domain,
        label: tenantDisplayLabel(record),
        subtitle: tenantDisplaySubtitle(record, agentCount),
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
  knowledgeCollectionId: string;
  wmRegistration?: WmDefinitionRegistrationResult;
}> {
  const domain = domainFromSiteUrl(input.siteRootUrl);
  const siteRootUrl = input.siteRootUrl.trim();

  const activeRole = await prisma.askbUserRole.findFirst({
    where: { email: input.email, isActive: true },
    orderBy: { updatedAt: 'desc' },
  });
  const activeTenantId = activeRole?.tenantId ?? personalDefaultTenantId(input.userId);

  const activeMeta = await prisma.askbTenant.findUnique({ where: { tenantId: activeTenantId } });
  let targetTenantId = activeTenantId;

  if (activeMeta?.domain && activeMeta.domain !== domain) {
    targetTenantId = mintAskableTenantId();
    await ensureTenantRecord(targetTenantId, input.userId);
  } else if (!activeMeta) {
    await ensureTenantRecord(activeTenantId, input.userId);
  }

  await prisma.askbTenant.update({
    where: { tenantId: targetTenantId },
    data: {
      domain,
      siteRootUrl,
      label: domain,
      ownerUserId: input.userId,
    },
  });

  const knowledgeCollectionId = await ensureWebsiteKnowledgeCollection(
    targetTenantId,
    input.userId,
  );

  const { wmRegistration } = await setActiveTenantForUser(
    input.email,
    input.userId,
    targetTenantId,
  );

  return { tenantId: targetTenantId, domain, siteRootUrl, knowledgeCollectionId, wmRegistration };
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

  if (!isAskableTenantId(normalized)) {
    throw new Error('Invalid workspace id');
  }

  await assertUserMayAccessTenant(normalized, userId, email);

  const existingRole = await prisma.askbUserRole.findUnique({
    where: { email_tenantId: { email, tenantId: normalized } },
  });

  const existingTenant = await prisma.askbTenant.findUnique({ where: { tenantId: normalized } });
  if (!existingTenant) {
    await ensureTenantRecord(normalized, userId);
  } else if (existingTenant.ownerUserId !== userId && !existingRole) {
    throw new Error('You do not have access to this workspace');
  }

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

  const wmRegistration = scheduleKnowledgeWmDefinitionsEnsure(normalized);

  return { tenantId: role.tenantId, role: role.role, wmRegistration };
}

/**
 * First-agent promotion is a no-op: workspaces keep stable askable-* tenant ids.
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
  return { tenantId: input.currentTenantId, promoted: false };
}
