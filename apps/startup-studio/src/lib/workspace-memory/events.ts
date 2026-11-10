import { getDbConfig } from '@/lib/db/config';
import { getPrisma } from '@/lib/db/client';

const memoryEvents: Array<{
  tenantId: string;
  userId: string;
  eventType: string;
  payload: unknown;
  createdAt: string;
}> = [];

export async function appendWorkspaceEvent(input: {
  tenantId: string;
  userId: string;
  eventType: string;
  payload: unknown;
}): Promise<void> {
  if (getDbConfig().mode !== 'prisma') {
    memoryEvents.push({
      ...input,
      createdAt: new Date().toISOString(),
    });
    return;
  }

  await getPrisma().founderWorkspaceEvent.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: input.eventType,
      payload: input.payload as object,
    },
  });
}

export function resetWorkspaceEventMemory() {
  memoryEvents.length = 0;
}
