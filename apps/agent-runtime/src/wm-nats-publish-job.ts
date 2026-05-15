import { randomUUID } from "node:crypto";
import type { JetStreamClient } from "nats";
import { config, jobStatusSubject } from "./config.js";
import { encodeJson } from "./nats.js";
import type { RuntimeJob } from "./types.js";

/** Enqueue a **`RuntimeJob`** on JetStream (same path as **`system`** **`POST /internal/jobs`**). */
export async function publishRuntimeJob(js: JetStreamClient, job: RuntimeJob): Promise<void> {
  const now = Date.now();
  const record = {
    jobId: job.jobId,
    status: "queued",
    submittedAt: job.submittedAt,
    enqueuedAt: now,
    payload: job.payload ?? {},
  };
  await js.publish(
    jobStatusSubject(job.jobId),
    encodeJson(record as unknown as Record<string, unknown>),
  );
  await js.publish(config.taskSubject, encodeJson(job as unknown as Record<string, unknown>));
  const k =
    job.payload && typeof job.payload === "object" && !Array.isArray(job.payload) && "kind" in job.payload
      ? String((job.payload as Record<string, unknown>).kind ?? "")
      : "";
  console.log(
    `[agent-runtime:nats] published jobId=${job.jobId} taskSubject=${config.taskSubject} payloadKind=${k || "(none)"}`,
  );
}

export function newWmStepDispatchJobId(): string {
  return `wm-step-${randomUUID()}`;
}
