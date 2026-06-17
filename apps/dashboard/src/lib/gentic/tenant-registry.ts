import prisma from '@repo/database';
import {
  ASKABLE_APP_PRODUCT,
  GENTIC_APP_PRODUCT,
  isGenticTenantId,
} from '@/lib/gentic/constants';

export { isGenticTenantId, isAskableTenantId, genticTenantIdForUser } from '@/lib/gentic/constants';

/**
 * Blocks Askable-only accounts from Gentic admin APIs unless they also have a gentic-* role.
 */
export async function assertGenticDashboardUser(userId: string, email: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { appProduct: true },
  });

  if (user?.appProduct === GENTIC_APP_PRODUCT) {
    return;
  }

  const genticRole = await prisma.askbUserRole.findFirst({
    where: {
      email,
      isActive: true,
      tenantId: { startsWith: 'gentic-' },
    },
    select: { tenantId: true },
  });

  if (genticRole && isGenticTenantId(genticRole.tenantId)) {
    return;
  }

  if (user?.appProduct === ASKABLE_APP_PRODUCT) {
    throw new Error('This account is not provisioned for Gentic Dashboard');
  }

  // Legacy users without appProduct may access after gentic role minting on dashboard login.
}
