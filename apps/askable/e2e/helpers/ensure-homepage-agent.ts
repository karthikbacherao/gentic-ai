/**
 * Ensures the homepage demo agent exists for E2E ws-session (POST /api/playground/ws-session).
 * Returns 404 "Agent not found or inactive" when `askable-homepage` is missing from the test DB.
 */
import { getTestPrisma, withDbRetry } from '../../src/test-utils/test-database';

export const HOMEPAGE_DEMO_AGENT_ID = 'askable-homepage';

const MINIMAL_HOMEPAGE_CONFIGURATION = {
  businessContext:
    'You are Askable, a helpful voice assistant for the Askable homepage demo. Answer briefly and naturally.',
  languageCode: 'en-IN',
  allowedDomains: [] as string[],
  dataCollection: true,
};

/** Upsert askable-homepage when absent (idempotent). */
export async function ensureHomepageDemoAgent(): Promise<void> {
  await withDbRetry('ensure askable-homepage agent', async () => {
    const prisma = getTestPrisma();
    const existing = await prisma.askbAgent.findUnique({
      where: { id: HOMEPAGE_DEMO_AGENT_ID },
      select: { id: true, status: true },
    });
    if (existing?.status === 'active') return;

    await prisma.askbAgent.upsert({
      where: { id: HOMEPAGE_DEMO_AGENT_ID },
      create: {
        id: HOMEPAGE_DEMO_AGENT_ID,
        tenantId: 'askable',
        userId: 'askable-system',
        name: 'Askable (Homepage)',
        type: 'support',
        status: 'active',
        knowledgeSourceIds: [],
        configuration: MINIMAL_HOMEPAGE_CONFIGURATION,
      },
      update: {
        status: 'active',
        configuration: MINIMAL_HOMEPAGE_CONFIGURATION,
        updatedAt: new Date(),
      },
    });

    if (!existing) {
      console.log('[e2e-setup] Created askable-homepage agent (was missing from test DB)');
    } else if (existing.status !== 'active') {
      console.log('[e2e-setup] Reactivated askable-homepage agent');
    }
  });
}
