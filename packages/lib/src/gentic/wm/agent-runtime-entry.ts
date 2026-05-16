/**
 * Slim surface for **`apps/agent-runtime`** — avoids **`compile-workflow-llm`** / registry loaders
 * that use **`import.meta`** (incompatible with agent-runtime **CommonJS** **`tsc`** check).
 */
export { createWmRedisClient } from './redis-completion-stream';
export {
  ackWmDispatchMessages,
  ensureWmDispatchConsumerGroup,
  readWmDispatchStubGroupMessages,
} from './redis-dispatch-consumer';
export {
  WM_DISPATCH_STREAM_KEY,
  workflowDispatchPayloadSchema,
  wmDispatchSequentialCompletionDedupeKey,
  type WorkflowDispatchPayload,
} from './redis-dispatch-stream';
export {
  tryHydrateWmDispatchEnvelopeWithPackagedRegistries,
  type HydratedAgentDispatch,
} from './hydrate-agent-dispatch';
export { WM_HITL_SYSTEM_AGENT_ID } from './hitl-constants';
export { WM_LEAD_EMAIL_SEND_AGENT_ID } from './lead-email-constants';
