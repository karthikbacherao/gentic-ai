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
} from './redis-dispatch-stream';
