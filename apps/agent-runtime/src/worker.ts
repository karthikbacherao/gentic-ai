import { createServer } from "node:http";
import { hostname } from "node:os";
import { config, jobStatusSubject } from "./config.js";
import { writeJson } from "./http.js";
import { connectNats, decodeJson, encodeJson } from "./nats.js";
import type { JobRecord, RuntimeJob } from "./types.js";
import { processAgentMemWorkflowEvent } from "./mem-processors.js";
import { getRuntimeMemService } from "./mem-runtime.js";
import { maybePostWorkflowManagerStepCompletedAfterMemJob } from "./wm-step-completion.js";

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

          let handledAsyncMem = false;
          if (hasAsyncMemProcessors) {
            const payload = task.payload ?? {};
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
