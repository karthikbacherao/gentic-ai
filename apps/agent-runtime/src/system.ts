import { createServer } from "node:http";
import { config, jobStatusSubject } from "./config.js";
import { readJsonBody, writeJson } from "./http.js";
import { connectNats, decodeJson, encodeJson } from "./nats.js";
import type { JobRecord, RuntimeJob } from "./types.js";
import type { NatsContext } from "./nats.js";

export async function enqueueRuntimeJob(
  natsContext: Pick<NatsContext, "js">,
  body: RuntimeJob,
  now: number = Date.now(),
): Promise<number> {
  const record: JobRecord = {
    jobId: body.jobId,
    status: "queued",
    submittedAt: body.submittedAt,
    enqueuedAt: now,
    payload: body.payload ?? {},
  };
  await natsContext.js.publish(
    jobStatusSubject(body.jobId),
    encodeJson(record as unknown as Record<string, unknown>)
  );
  await natsContext.js.publish(
    config.taskSubject,
    encodeJson(body as unknown as Record<string, unknown>)
  );
  return now;
}

const start = async (): Promise<void> => {
  let natsContext: NatsContext | null = null;
  const initializeNats = async (): Promise<void> => {
    natsContext = await connectNats();
  };

  void initializeNats().catch((error) => {
    console.error("NATS initialization failed", error);
  });

  const server = createServer(async (req, res) => {
    try {
      if (req.method === "GET" && req.url === "/health") {
        writeJson(res, 200, {
          ok: true,
          role: "system",
          natsConnected: Boolean(natsContext)
        });
        return;
      }

      if (req.method === "POST" && req.url === "/internal/jobs") {
        if (!natsContext) {
          writeJson(res, 503, { error: "NATS not ready yet" });
          return;
        }

        const body = await readJsonBody<RuntimeJob>(req);
        if (!body?.jobId || !body.submittedAt) {
          writeJson(res, 400, { error: "Missing jobId or submittedAt" });
          return;
        }

        const payload = body.payload ?? {};
        const payloadKind =
          payload && typeof payload === "object" && !Array.isArray(payload) && "kind" in payload
            ? String((payload as Record<string, unknown>).kind ?? "")
            : "";
        console.log(
          `[agent-runtime:system] enqueue JetStream jobId=${body.jobId} subject=${config.taskSubject} statusSubject=${jobStatusSubject(body.jobId)} payloadKind=${payloadKind || "(none)"} payloadKeys=${Object.keys(payload).join(",")}`,
        );
        const now = await enqueueRuntimeJob(natsContext, body);

        writeJson(res, 202, { accepted: true, jobId: body.jobId, enqueuedAt: now });
        return;
      }

      if (req.method === "GET" && req.url?.startsWith("/internal/jobs/")) {
        if (!natsContext) {
          writeJson(res, 503, { error: "NATS not ready yet" });
          return;
        }

        const jobId = req.url.replace("/internal/jobs/", "");
        const message = await natsContext.jsm.streams.getMessage(config.statusStream, {
          last_by_subj: jobStatusSubject(jobId)
        });
        if (!message) {
          writeJson(res, 404, { error: "Job not found", jobId });
          return;
        }
        writeJson(res, 200, decodeJson<JobRecord>(message.data));
        return;
      }

      writeJson(res, 404, { error: "Not found" });
    } catch (error) {
      writeJson(res, 500, { error: "System service error", details: String(error) });
    }
  });

  server.listen(config.systemPort, () => {
    console.log(`system service listening on :${config.systemPort}`);
    console.log(
      "[agent-runtime:system] Enqueues JetStream jobs for POST /internal/jobs (from super). Not used by Workflow Manager instance start.",
    );
  });
};

/** tsup CJS bundles have no `import.meta.url`; match the process entry script instead. */
function isSystemEntrypoint(): boolean {
  return /[/\\]system\.(js|cjs|mjs|ts)$/.test(process.argv[1] ?? "");
}

if (isSystemEntrypoint()) {
  start().catch((error) => {
    console.error("system crashed", error);
    process.exit(1);
  });
}
