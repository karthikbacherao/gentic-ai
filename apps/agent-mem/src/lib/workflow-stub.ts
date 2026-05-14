import type {
  MemAddedWorkflowEvent,
  MemLinkDeletedWorkflowEvent,
  MemLinkUpsertedWorkflowEvent,
  MemNode,
  MemNodeUpdatedWorkflowEvent,
  MemSweepRecencyDecayCompletedEvent,
} from '@repo/lib/gentic/mem';
import {
  memAddedWorkflowEventSchema,
  memLinkDeletedWorkflowEventSchema,
  memLinkUpsertedWorkflowEventSchema,
  memNodeUpdatedWorkflowEventSchema,
  memSweepRecencyDecayCompletedEventSchema,
} from '@repo/lib/gentic/mem';
import {
  ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured,
  isAgentMemWorkflowWmStrictEgressEnabled,
  startWorkflowManagerMemoryEventDurableLifecycleIfConfigured,
} from './workflow-manager-client';
import { postWorkflowWebhookIfConfigured } from './workflow-webhook-client';
import { startAgentRuntimeWorkflowEventIfConfigured } from './workflow-runtime-client';

async function enqueueWorkflowEventBestEffort(payload: Record<string, unknown>, eventType: string): Promise<void> {
  const tenantId = typeof payload.tenantId === 'string' ? payload.tenantId : undefined;
  await ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured(tenantId).catch(() => false);
  const wm = await startWorkflowManagerMemoryEventDurableLifecycleIfConfigured(payload).catch(() => ({
    configured: false,
    accepted: false,
    attempts: 0,
  }));
  if (wm.accepted) return;
  if (wm.configured && isAgentMemWorkflowWmStrictEgressEnabled()) {
    console.warn(
      `[agent-mem] workflow egress: WM did not accept ${eventType} (strict mode) — skipping agent-runtime and webhook`,
    );
    return;
  }
  const sentToRuntime = await startAgentRuntimeWorkflowEventIfConfigured(payload).catch(() => false);
  if (sentToRuntime) return;
  await postWorkflowWebhookIfConfigured(payload).catch(() => {
    console.warn(`[agent-mem] workflow egress failed for ${eventType}`);
  });
}

/**
 * Validates + forwards to **`AGENT_MEM_WORKFLOW_WEBHOOK_URL`** when set; logs in development otherwise.
 */
export async function enqueueMemAddedAfterWrite(event: MemAddedWorkflowEvent): Promise<void> {
  memAddedWorkflowEventSchema.parse(event);
  if (process.env.NODE_ENV === 'development') {
    console.info('[agent-mem] workflow stub: mem.node.added', event.nodeId);
  }
  await enqueueWorkflowEventBestEffort(event as Record<string, unknown>, 'mem.node.added');
}

/** Shape for **`mem.node.updated`** after reinforce / suppress REST writes. */
export function workflowEventForMemNodeUpdated(
  node: MemNode,
  reason: 'reinforce' | 'suppress',
): MemNodeUpdatedWorkflowEvent {
  const evt: MemNodeUpdatedWorkflowEvent = {
    eventType: 'mem.node.updated',
    tenantId: node.tenantId,
    nodeId: node.id,
    userId: node.userId,
    spaceName: node.spaceName,
    nodeType: node.nodeType,
    schemaVersion: node.schemaVersion,
    reason,
    scores: {
      reinforcement: node.scores.reinforcement,
      suppression: node.scores.suppression,
    },
  };
  if (reason === 'suppress' && node.policy.suppressUntil !== undefined) {
    return { ...evt, suppressUntil: node.policy.suppressUntil };
  }
  return evt;
}

export async function enqueueMemNodeUpdated(event: MemNodeUpdatedWorkflowEvent): Promise<void> {
  memNodeUpdatedWorkflowEventSchema.parse(event);
  if (process.env.NODE_ENV === 'development') {
    console.info('[agent-mem] workflow stub: mem.node.updated', event.nodeId, event.reason);
  }
  await enqueueWorkflowEventBestEffort(trimUndefined(event), 'mem.node.updated');
}

/** Omit JSON **`undefined`** fields (e.g. optional **`suppressUntil`**) before **`POST`**. */
function trimUndefined(event: MemNodeUpdatedWorkflowEvent): Record<string, unknown> {
  const out: Record<string, unknown> = { ...event };
  if (out.suppressUntil === undefined) delete out.suppressUntil;
  return out;
}

export async function enqueueRecencySweepCompleted(event: MemSweepRecencyDecayCompletedEvent): Promise<void> {
  memSweepRecencyDecayCompletedEventSchema.parse(event);
  if (process.env.NODE_ENV === 'development') {
    console.info('[agent-mem] workflow stub: mem.sweep.recency_decay.completed', {
      userId: event.userId,
      updatedCount: event.updatedCount,
      examinedCount: event.examinedCount,
    });
  }
  await enqueueWorkflowEventBestEffort(event as Record<string, unknown>, 'mem.sweep.recency_decay.completed');
}

export async function enqueueMemLinkUpserted(event: MemLinkUpsertedWorkflowEvent): Promise<void> {
  memLinkUpsertedWorkflowEventSchema.parse(event);
  if (process.env.NODE_ENV === 'development') {
    console.info('[agent-mem] workflow stub: mem.link.upserted', event.linkId, event.relationType);
  }
  await enqueueWorkflowEventBestEffort(event as Record<string, unknown>, 'mem.link.upserted');
}

export async function enqueueMemLinkDeleted(event: MemLinkDeletedWorkflowEvent): Promise<void> {
  memLinkDeletedWorkflowEventSchema.parse(event);
  if (process.env.NODE_ENV === 'development') {
    console.info('[agent-mem] workflow stub: mem.link.deleted', event.linkId);
  }
  await enqueueWorkflowEventBestEffort(event as Record<string, unknown>, 'mem.link.deleted');
}
