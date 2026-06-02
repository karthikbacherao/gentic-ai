import { describe, expect, it, vi } from "vitest";
import { enqueueRuntimeJob } from "./system.js";
import { config, jobStatusSubject } from "./config.js";
import { decodeJson } from "./nats.js";
import { newWmStepDispatchJobId, publishRuntimeJob } from "./wm-nats-publish-job.js";
import type { RuntimeJob } from "./types.js";

describe("NATS job submission paths", () => {
  it("submits queued status + task message via system enqueue path", async () => {
    const publish = vi.fn(async () => ({ seq: 1 }));
    const job: RuntimeJob = {
      jobId: "job-system-1",
      submittedAt: 1710000000000,
      payload: { kind: "wm_step_dispatch", hello: "world" },
    };
    const now = 1710000001234;

    const enqueuedAt = await enqueueRuntimeJob({ js: { publish } as any }, job, now);

    expect(enqueuedAt).toBe(now);
    expect(publish).toHaveBeenCalledTimes(2);
    expect(publish.mock.calls[0][0]).toBe(jobStatusSubject(job.jobId));
    expect(publish.mock.calls[1][0]).toBe(config.taskSubject);

    const statusRecord = decodeJson<Record<string, unknown>>(publish.mock.calls[0][1]);
    expect(statusRecord).toMatchObject({
      jobId: "job-system-1",
      status: "queued",
      submittedAt: 1710000000000,
      enqueuedAt: now,
      payload: { kind: "wm_step_dispatch", hello: "world" },
    });

    const taskMessage = decodeJson<Record<string, unknown>>(publish.mock.calls[1][1]);
    expect(taskMessage).toMatchObject({
      jobId: "job-system-1",
      submittedAt: 1710000000000,
      payload: { kind: "wm_step_dispatch", hello: "world" },
    });
  });

  it("submits queued status + task message via bridge publish path", async () => {
    const publish = vi.fn(async () => ({ seq: 1 }));
    const job: RuntimeJob = {
      jobId: "wm-step-bridge-1",
      submittedAt: 1720000000000,
      payload: { kind: "wm_step_dispatch", stepId: "extract" },
    };

    await publishRuntimeJob({ publish } as any, job);

    expect(publish).toHaveBeenCalledTimes(2);
    expect(publish.mock.calls[0][0]).toBe(jobStatusSubject(job.jobId));
    expect(publish.mock.calls[1][0]).toBe(config.taskSubject);

    const statusRecord = decodeJson<Record<string, unknown>>(publish.mock.calls[0][1]);
    expect(statusRecord.jobId).toBe("wm-step-bridge-1");
    expect(statusRecord.status).toBe("queued");
    expect(statusRecord.submittedAt).toBe(1720000000000);
    expect(statusRecord.payload).toEqual({ kind: "wm_step_dispatch", stepId: "extract" });

    const taskMessage = decodeJson<Record<string, unknown>>(publish.mock.calls[1][1]);
    expect(taskMessage).toMatchObject({
      jobId: "wm-step-bridge-1",
      submittedAt: 1720000000000,
      payload: { kind: "wm_step_dispatch", stepId: "extract" },
    });
  });

  it("creates wm step ids with expected prefix", () => {
    const jobId = newWmStepDispatchJobId();
    expect(jobId).toMatch(/^wm-step-/);
    expect(jobId.length).toBeGreaterThan("wm-step-".length);
  });
});
