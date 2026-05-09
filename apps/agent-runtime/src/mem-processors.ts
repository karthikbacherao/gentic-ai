import { type MemService } from '@repo/lib/gentic/mem';

type AgentMemWorkflowEvent = Record<string, unknown>;

export type AgentMemProcessorDeps = {
  service: MemService;
  jobId?: string;
};

export async function processAgentMemWorkflowEvent(
  event: AgentMemWorkflowEvent,
  deps: AgentMemProcessorDeps,
): Promise<{ handled: boolean; created?: string[] }> {
  const tenantId = typeof event.tenantId === 'string' ? event.tenantId : '';
  if (!tenantId) return { handled: false };
  return deps.service.processWorkflowEvent(
    { tenantId, actorType: 'agent_runtime', scopes: ['workflow:consume'], traceId: deps.jobId },
    event,
  );
}

