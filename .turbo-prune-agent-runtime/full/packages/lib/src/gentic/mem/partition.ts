/**
 * Partition helpers for AgentMem keys (logical scope, Redis index layout adapters use these).
 */
export type MemSpaceKey = {
  tenantId: string;
  userId: string;
  spaceName: string;
};

/** Reserved non-human userId values (§2.1). */
export const RESERVED_USER_IDS = ['collective', 'system'] as const;
export type ReservedUserId = (typeof RESERVED_USER_IDS)[number];

export function isReservedUserId(userId: string): userId is ReservedUserId {
  return (RESERVED_USER_IDS as readonly string[]).includes(userId);
}

export function spaceIndexKey(tenantId: string, userId: string, spaceName: string): string {
  return `${tenantId}:${userId}:${spaceName}`;
}
