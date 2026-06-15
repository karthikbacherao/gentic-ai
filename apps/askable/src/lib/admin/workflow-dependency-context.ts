/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/admin/workflow-dependency-context
 *
 * Loads tenant integration connections and knowledge publication stats for
 * {@link validateWorkflowDependencies} (P1X-4c–d, Wave 2).
 */

import prisma from '@repo/database';
import { IntegrationConnectionStatus } from '@repo/database/client';
import type { WorkflowDependencyContext } from '@repo/lib/gentic/wm';

/**
 * Loads tenant integration connections and knowledge publication stats for workflow dependency validation (P1X-4c–d).
 */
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
