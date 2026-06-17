import prisma from '@repo/database';
import {
  GENTIC_APP_PRODUCT,
  GENTIC_DEFAULT_ROLE,
  GENTIC_TENANT_LABEL,
  genticTenantIdForUser,
} from './constants';

export {
  GENTIC_TENANT_ID,
  GENTIC_TENANT_LABEL,
  GENTIC_DEFAULT_ROLE,
  GENTIC_APP_PRODUCT,
  genticTenantIdForUser,
  isGenticTenantId,
} from './constants';

/**
 * Ensures the Gentic operator workspace row exists for `gentic-{userId}`.
 */
export async function ensureGenticWorkspace(
  ownerUserId: string,
  tenantId: string = genticTenantIdForUser(ownerUserId),
): Promise<void> {
  await prisma.askbTenant.upsert({
    where: { tenantId },
    update: {},
    create: {
      tenantId,
      ownerUserId,
      label: GENTIC_TENANT_LABEL,
    },
  });
}

/**
 * Provisions Gentic Dashboard RBAC: `tenantId = gentic-{userId}`, single workspace.
 * Sets `User.appProduct` on first create via dashboard login.
 */
export async function ensureGenticUserRole(
  email: string,
  userId: string,
): Promise<{ tenantId: string; role: string }> {
  const tenantId = genticTenantIdForUser(userId);
  await ensureGenticWorkspace(userId, tenantId);

  const userRole = await prisma.askbUserRole.upsert({
    where: {
      email_tenantId: {
        email,
        tenantId,
      },
    },
    update: { isActive: true },
    create: {
      email,
      role: GENTIC_DEFAULT_ROLE,
      tenantId,
      isActive: true,
    },
  });

  return {
    tenantId,
    role: userRole.role,
  };
}

export async function ensureGenticAppProductOnCreate(userId: string): Promise<void> {
  await prisma.user.updateMany({
    where: { id: userId, appProduct: null },
    data: { appProduct: GENTIC_APP_PRODUCT },
  });
}
