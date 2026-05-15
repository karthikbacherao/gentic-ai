import { WM_STEP_DISPATCH_JOB_KIND } from "./wm-dispatch-constants.js";

export type WmStepJobRedisMeta = {
  streamKey: string;
  groupName: string;
  entryId: string;
  /**
   * Injected by **`wm-dispatch-bridge`** so workers can **XACK** without duplicating Redis env
   * (**`AGENT_RUNTIME_WM_REDIS_URL`** / **`WORKFLOW_MANAGER_REDIS_URL`**).
   */
  redisUrl?: string;
};

export type WmStepDispatchJobPayload = {
  kind: typeof WM_STEP_DISPATCH_JOB_KIND;
  /** Serialized **`WorkflowDispatchPayload`** (Redis **`json`** field without **`schemaVersion`**). */
  dispatch: Record<string, unknown>;
  redis: WmStepJobRedisMeta;
  /**
   * Injected by **`wm-dispatch-bridge`** so workers can call **`workflow-completions`**
   * without duplicating **`AGENT_RUNTIME_WORKFLOW_MANAGER_BASE_URL`** / **`WORKFLOW_MANAGER_BASE_URL`** env.
   */
  workflowManagerBaseUrl?: string;
  /** Optional; injected when the bridge process has a bearer/token (same trust domain as internal NATS). */
  workflowManagerBearer?: string;
};
