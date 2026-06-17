import prisma from '@repo/database';
import { IntegrationConnectionStatus } from '@repo/database/client';
import type { WorkflowDependencyContext } from '@repo/lib/gentic/wm';

export async function loadWorkflowDependencyContext(
  tenantId: string,
): Promise<WorkflowDependencyContext> {
  const [connections, collections] = await Promise.all([
    prisma.integrationConnection.findMany({
      where: {
        tenantId,
        status: IntegrationConnectionStatus.ACTIVE,
        deletedAt: null,
      },
      select: {
        id: true,
        vendor: true,
        status: true,
        profile: { select: { id: true } },
      },
    }),
    prisma.askbKnowledgeCollection.findMany({
      where: { tenantId, status: 'active' },
      select: {
        id: true,
        key: true,
        publication: {
          select: {
            sourceDocumentCount: true,
            sourceChunkCount: true,
          },
        },
      },
    }),
  ]);

  return {
    connections: connections.map((c) => ({
      id: c.id,
      vendor: c.vendor,
      status: c.status,
      hasProfile: Boolean(c.profile),
    })),
    collections: collections.map((c) => ({
      id: c.id,
      key: c.key,
      sourceDocumentCount: c.publication?.sourceDocumentCount ?? 0,
      sourceChunkCount: c.publication?.sourceChunkCount ?? 0,
    })),
  };
}
