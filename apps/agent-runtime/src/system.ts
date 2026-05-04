import { createServer } from "node:http";
import { config, jobStatusSubject } from "./config.js";
import { readJsonBody, writeJson } from "./http.js";
import { connectNats, decodeJson, encodeJson } from "./nats.js";
import type { JobRecord, RuntimeJob } from "./types.js";

const start = async (): Promise<void> => {
  const { js, jsm } = await connectNats();

  const server = createServer(async (req, res) => {
    try {
      if (req.method === "GET" && req.url === "/health") {
        writeJson(res, 200, { ok: true, role: "system" });
        return;
      }

      if (req.method === "POST" && req.url === "/internal/jobs") {
        const body = await readJsonBody<RuntimeJob>(req);
        if (!body?.jobId || !body.submittedAt) {
          writeJson(res, 400, { error: "Missing jobId or submittedAt" });
          return;
        }

        const now = Date.now();
        const record: JobRecord = {
          jobId: body.jobId,
          status: "queued",
          submittedAt: body.submittedAt,
          enqueuedAt: now,
          payload: body.payload ?? {}
        };
        await js.publish(
          jobStatusSubject(body.jobId),
          encodeJson(record as unknown as Record<string, unknown>)
        );
        await js.publish(
          config.taskSubject,
          encodeJson(body as unknown as Record<string, unknown>)
        );

        writeJson(res, 202, { accepted: true, jobId: body.jobId, enqueuedAt: now });
        return;
      }

      if (req.method === "GET" && req.url?.startsWith("/internal/jobs/")) {
        const jobId = req.url.replace("/internal/jobs/", "");
        const message = await jsm.streams.getMessage(config.statusStream, {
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
  });
};

start().catch((error) => {
  console.error("system crashed", error);
  process.exit(1);
});
