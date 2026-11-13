import { encodeJsonForStorage } from '@/lib/crypto';
import { eventPayloadCtx } from '@/lib/crypto/field-contexts';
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
  const storedPayload = encodeJsonForStorage(
    input.payload,
    eventPayloadCtx({
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: input.eventType,
    }),
  );

  if (getDbConfig().mode !== 'prisma') {
    memoryEvents.push({
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: input.eventType,
      payload: storedPayload,
      createdAt: new Date().toISOString(),
    });
    return;
  }

  await getPrisma().founderWorkspaceEvent.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: input.eventType,
      payload: storedPayload as object,
    },
  });
}

export function resetWorkspaceEventMemory() {
  memoryEvents.length = 0;
}
