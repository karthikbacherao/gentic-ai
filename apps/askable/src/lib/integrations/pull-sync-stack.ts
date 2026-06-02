import prisma from '@repo/database';
import {
  createIntegrationPullSyncStack,
  type IntegrationPullSyncStack,
} from '@repo/integrations';

let cached: IntegrationPullSyncStack | null = null;

/** Lazy worker stack — avoids GCP Secret Manager init during `next build`. */
export function getIntegrationPullSyncStack(): IntegrationPullSyncStack {
  if (!cached) {
    cached = createIntegrationPullSyncStack(prisma);
  }
  return cached;
}
