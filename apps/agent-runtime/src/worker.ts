import { createServer } from "node:http";
import { hostname } from "node:os";
import { config, jobStatusSubject } from "./config.js";
import { writeJson } from "./http.js";
import { connectNats, decodeJson, encodeJson } from "./nats.js";
import type { JobRecord, RuntimeJob } from "./types.js";
import { processAgentMemWorkflowEvent } from "./mem-processors.js";
import { getRuntimeMemService } from "./mem-runtime.js";
import { maybePostWorkflowManagerStepCompletedAfterMemJob } from "./wm-step-completion.js";
import { WM_STEP_DISPATCH_JOB_KIND } from "./wm-dispatch-constants.js";
import { processWmStepDispatchJob } from "./wm-step-handler.js";

const workerId = process.env.WORKER_ID ?? hostname();

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const randomJitter = (): number =>
  Math.floor(Math.random() * (config.processingJitterMs + 1));

const startMetricsServer = (): void => {
  const server = createServer((req, res) => {
    if (req.method === "GET" && req.url === "/health") {
      writeJson(res, 200, { ok: true, role: "worker", workerId });
      return;
    }
    writeJson(res, 404, { error: "Not found" });
  });
  server.on("error", (error) => {
    console.error("worker metrics server failed to bind", error);
  });
  server.listen(config.workerMetricsPort, "0.0.0.0", () => {
    console.log(`worker metrics listening on :${config.workerMetricsPort}`);
  });
};

const run = async (): Promise<void> => {
  startMetricsServer();
  console.log(
    "[agent-runtime:worker] Workflow Manager (POST /api/v1/instances) does not call super/system — it XADDs Redis only. " +
      "Run `npm run dev:wm-dispatch-bridge` with Redis + WM API base URL in env (AGENT_RUNTIME_* or WORKFLOW_MANAGER_* fallbacks, bearer if needed). " +
      "The bridge embeds redisUrl on each job so workers can XACK without Redis env on the worker. " +
      "super/system logs appear only for POST /jobs on the super HTTP port.",
  );
  while (true) {
    try {
      const { js } = await connectNats();
      const consumer = await js.consumers.get(
        config.taskStream,
        config.workerConsumerDurable
      );
      console.log(`worker ${workerId} listening to ${config.taskStream}`);

      const messages = await consumer.consume();
      for await (const message of messages) {
        const task = decodeJson<RuntimeJob>(message.data);
        const startedAt = Date.now();
        const submittedAt = Number(task.submittedAt || startedAt);
        const enqueuedAt = Number(task.submittedAt || startedAt);
        const rawPayloadEarly = task.payload ?? {};
        const kindEarly =
          rawPayloadEarly && typeof rawPayloadEarly === "object" && !Array.isArray(rawPayloadEarly)
            ? String((rawPayloadEarly as Record<string, unknown>).kind ?? "")
            : "";
        const seq =
          typeof (message as { seq?: number }).seq === "number"
            ? String((message as { seq: number }).seq)
            : "?";
        console.log(
          `[agent-runtime:worker] recv jobId=${task.jobId} workerId=${workerId} seq=${seq} payloadKind=${kindEarly || "legacy"} queueLatencyMs=${startedAt - enqueuedAt}`,
        );

        const processingRecord: JobRecord = {
          jobId: task.jobId,
          status: "processing",
          submittedAt,
          enqueuedAt,
          startedAt,
          queueLatencyMs: startedAt - enqueuedAt,
          workerId,
          payload: task.payload ?? {}
        };
        await js.publish(
          jobStatusSubject(task.jobId),
          encodeJson(processingRecord as unknown as Record<string, unknown>)
        );

        try {
          const processingDelay = config.defaultProcessingMs + randomJitter();
          const hasAsyncMemProcessors = Boolean(config.agentMemRedisUrl);
          const rawPayload = task.payload ?? {};
          const isWmStepDispatch =
            rawPayload.kind === WM_STEP_DISPATCH_JOB_KIND &&
            rawPayload.dispatch &&
            typeof rawPayload.dispatch === "object" &&
            !Array.isArray(rawPayload.dispatch) &&
            rawPayload.redis &&
            typeof rawPayload.redis === "object" &&
            !Array.isArray(rawPayload.redis);

          if (isWmStepDispatch) {
            const redis = rawPayload.redis as Record<string, unknown>;
            const streamKey = typeof redis.streamKey === "string" ? redis.streamKey : "";
            const groupName = typeof redis.groupName === "string" ? redis.groupName : "";
            const entryId = typeof redis.entryId === "string" ? redis.entryId : "";
            const redisUrl = typeof redis.redisUrl === "string" ? redis.redisUrl : undefined;
            const workflowManagerBaseUrl =
              typeof rawPayload.workflowManagerBaseUrl === "string"
                ? rawPayload.workflowManagerBaseUrl
                : undefined;
            const workflowManagerBearer =
              typeof rawPayload.workflowManagerBearer === "string"
                ? rawPayload.workflowManagerBearer
                : undefined;
            const d = rawPayload.dispatch as Record<string, unknown>;
            const stepId = typeof d.stepId === "string" ? d.stepId : "";
            const instanceId = typeof d.instanceId === "string" ? d.instanceId : "";
            const tenantId = typeof d.tenantId === "string" ? d.tenantId : "";
            console.log(
              `[agent-runtime:worker] wm_step_dispatch start jobId=${task.jobId} instanceId=${instanceId} stepId=${stepId} tenantId=${tenantId} redisEntryId=${entryId}`,
            );
            const settle = await processWmStepDispatchJob({
              dispatchRaw: rawPayload.dispatch as Record<string, unknown>,
              redis: { streamKey, groupName, entryId, redisUrl },
              workflowManagerBaseUrl,
              workflowManagerBearer,
            });
            const completedAt = Date.now();
            console.log(
              `[agent-runtime:worker] wm_step_dispatch done jobId=${task.jobId} stepId=${stepId} settle=${settle} processingMs=${completedAt - startedAt}`,
            );
            if (settle === "ack") {
              const doneRecord: JobRecord = {
                ...processingRecord,
                status: "done",
                completedAt,
                processingLatencyMs: completedAt - startedAt,
                totalLatencyMs: completedAt - submittedAt,
              };
              await js.publish(
                jobStatusSubject(task.jobId),
                encodeJson(doneRecord as unknown as Record<string, unknown>),
              );
              message.ack();
            } else if (settle === "nak") {
              const failedRecord: JobRecord = {
                ...processingRecord,
                status: "failed",
                completedAt,
                totalLatencyMs: completedAt - submittedAt,
                error: "wm_step_dispatch_will_retry",
              };
              await js.publish(
                jobStatusSubject(task.jobId),
                encodeJson(failedRecord as unknown as Record<string, unknown>),
              );
              message.nak(5000);
            } else {
              const failedRecord: JobRecord = {
                ...processingRecord,
                status: "failed",
                completedAt,
                totalLatencyMs: completedAt - submittedAt,
                error: "wm_step_dispatch_terminal",
              };
              await js.publish(
                jobStatusSubject(task.jobId),
                encodeJson(failedRecord as unknown as Record<string, unknown>),
              );
              message.term();
            }
            continue;
          }

          let handledAsyncMem = false;
          if (hasAsyncMemProcessors) {
            const payload = rawPayload;
            const service = getRuntimeMemService(config.agentMemRedisUrl!);
            const result = await processAgentMemWorkflowEvent(
              payload as Record<string, unknown> as any,
              {
                service,
                jobId: task.jobId,
              },
            );
            handledAsyncMem = result.handled;
            if (handledAsyncMem) {
              await maybePostWorkflowManagerStepCompletedAfterMemJob(
                payload as Record<string, unknown>,
              );
            }
          }

          // Preserve legacy latency simulation when we did not actually process anything.
          if (!handledAsyncMem) {
            console.log(
              `[agent-runtime:worker] legacy/mem path jobId=${task.jobId} mem=${handledAsyncMem} delayMs=${processingDelay}`,
            );
            await sleep(processingDelay);
          }
          const completedAt = Date.now();

          const doneRecord: JobRecord = {
            ...processingRecord,
            status: "done",
            completedAt,
            processingLatencyMs: completedAt - startedAt,
            totalLatencyMs: completedAt - submittedAt
          };
          await js.publish(
            jobStatusSubject(task.jobId),
            encodeJson(doneRecord as unknown as Record<string, unknown>)
          );
          message.ack();
        } catch (error) {
          const failedAt = Date.now();
          console.error(
            `[agent-runtime:worker] job failed jobId=${task.jobId} error=${String(error)}`,
            error,
          );
          const failedRecord: JobRecord = {
            ...processingRecord,
            status: "failed",
            completedAt: failedAt,
            totalLatencyMs: failedAt - submittedAt,
            error: String(error)
          };
          await js.publish(
            jobStatusSubject(task.jobId),
            encodeJson(failedRecord as unknown as Record<string, unknown>)
          );
          message.ack();
        }
      }
    } catch (error) {
      console.error("worker loop error; retrying", error);
      await sleep(2000);
    }
  }
};

void run();
