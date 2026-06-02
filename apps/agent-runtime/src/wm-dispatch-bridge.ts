import { hostname } from "node:os";
import {
  WM_DISPATCH_STREAM_KEY,
  ackWmDispatchMessages,
  createWmRedisClient,
  ensureWmDispatchConsumerGroup,
  readWmDispatchStubGroupMessages,
} from "@repo/lib/gentic/wm/agent-runtime-entry";
import { config } from "./config.js";
import { connectNats, type NatsContext } from "./nats.js";
import { AGENT_RUNTIME_WM_DISPATCH_GROUP, WM_STEP_DISPATCH_JOB_KIND } from "./wm-dispatch-constants.js";
import { newWmStepDispatchJobId, publishRuntimeJob } from "./wm-nats-publish-job.js";

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Reads **`askable:wm:dispatch:v1`** for **`AGENT_RUNTIME_WM_DISPATCH_GROUP`** and publishes **`RuntimeJob`**
 * messages on the agent-runtime JetStream task subject so **`worker`** pods execute WM sequential steps.
 *
 * **`sequential`** and **`human_approval`** are published to NATS; the worker runs LLM steps or **`askable.hitl`** email notify, then **XACK**s Redis.
 * **`parallelMap`** is **XACK**d here without a worker (shard executors / WM synthetic path handle those).
 */
const run = async (): Promise<void> => {
  const redisUrl = config.agentRuntimeWmRedisUrl;
  if (!redisUrl) {
    console.error(
      "[wm-dispatch-bridge] Missing Redis URL. Set AGENT_RUNTIME_WM_REDIS_URL or export WORKFLOW_MANAGER_REDIS_URL (same value as Workflow Manager uses for WORKFLOW_MANAGER_REDIS_URL).",
    );
    process.exit(1);
  }

  const consumerName =
    config.wmDispatchConsumerName ||
    `agent-runtime-bridge-${hostname()}-${process.pid}`;

  const redis = createWmRedisClient(redisUrl);
  await ensureWmDispatchConsumerGroup(redis, WM_DISPATCH_STREAM_KEY, AGENT_RUNTIME_WM_DISPATCH_GROUP);

  console.log(
    `[wm-dispatch-bridge] listening stream=${WM_DISPATCH_STREAM_KEY} group=${AGENT_RUNTIME_WM_DISPATCH_GROUP} consumer=${consumerName}`,
  );
  console.log(
    "[wm-dispatch-bridge] Bridges WM Redis dispatch → NATS so workers can POST workflow-completions. " +
      "Without this, WM instances stay at STEP_ENQUEUED while worker/super/system stay idle.",
  );
  if (!config.workflowManagerBaseUrl.trim()) {
    console.warn(
      "[wm-dispatch-bridge] AGENT_RUNTIME_WORKFLOW_MANAGER_BASE_URL / WORKFLOW_MANAGER_BASE_URL is unset — sequential jobs will lack workflowManagerBaseUrl until you set it on the bridge (workers will NAK).",
    );
  }

  let natsContext: NatsContext | null = null;
  const getNatsJs = async () => {
    if (!natsContext) {
      natsContext = await connectNats();
      console.log("[wm-dispatch-bridge] NATS connected");
    }
    return natsContext.js;
  };

  while (true) {
    try {
      const js = await getNatsJs();
      const { streamKey, entries } = await readWmDispatchStubGroupMessages(redis, {
        streamKey: WM_DISPATCH_STREAM_KEY,
        groupName: AGENT_RUNTIME_WM_DISPATCH_GROUP,
        consumerName,
        count: config.wmDispatchReadCount,
        blockMs: config.wmDispatchBlockMs,
      });

      if (entries.length > 0) {
        console.log(`[wm-dispatch-bridge] redis batch entries=${entries.length} stream=${streamKey}`);
      }

      const ackNow: string[] = [];
      let invalid = 0;
      let skippedAck = 0;
      for (const entry of entries) {
        if (entry.kind === "invalid") {
          invalid += 1;
          ackNow.push(entry.id);
          continue;
        }
        const p = entry.payload;
        if (p.stepKind === "parallelMap") {
          skippedAck += 1;
          console.log(
            `[wm-dispatch-bridge] skip+ack redisId=${entry.id} stepKind=${p.stepKind} stepId=${p.stepId} instanceId=${p.instanceId}`,
          );
          ackNow.push(entry.id);
          continue;
        }
        if (p.stepKind !== "sequential" && p.stepKind !== "human_approval") {
          skippedAck += 1;
          console.log(
            `[wm-dispatch-bridge] skip+ack redisId=${entry.id} stepKind=${p.stepKind} stepId=${p.stepId} instanceId=${p.instanceId}`,
          );
          ackNow.push(entry.id);
          continue;
        }

        const jobId = newWmStepDispatchJobId();
        const submittedAt = Date.now();
        console.log(
          `[wm-dispatch-bridge] → NATS jobId=${jobId} redisId=${entry.id} stepId=${p.stepId} instanceId=${p.instanceId} tenantId=${p.tenantId} correlationId=${p.correlationId ?? ""}`,
        );
        const wmBase = config.workflowManagerBaseUrl.replace(/\/+$/, "");
        const wmBearer = config.workflowManagerBearer.trim();
        await publishRuntimeJob(js, {
          jobId,
          submittedAt,
          payload: {
            kind: WM_STEP_DISPATCH_JOB_KIND,
            dispatch: { ...p } as unknown as Record<string, unknown>,
            redis: {
              streamKey,
              groupName: AGENT_RUNTIME_WM_DISPATCH_GROUP,
              entryId: entry.id,
              redisUrl,
            },
            ...(wmBase ? { workflowManagerBaseUrl: wmBase } : {}),
            ...(wmBearer ? { workflowManagerBearer: wmBearer } : {}),
          },
        });
      }

      if (ackNow.length > 0) {
        await ackWmDispatchMessages(redis, streamKey, AGENT_RUNTIME_WM_DISPATCH_GROUP, ackNow);
        if (invalid > 0 || skippedAck > 0) {
          console.log(
            `[wm-dispatch-bridge] xack count=${ackNow.length} invalid=${invalid} skipped=${skippedAck}`,
          );
        }
      }
    } catch (e) {
      console.error("[wm-dispatch-bridge] loop error; backing off", e);
      natsContext = null;
      await sleep(2000);
    }
  }
};

void run();
