import { createServer } from "node:http";
import { request as httpRequest } from "node:http";
import { config } from "./config.js";
import { readJsonBody, writeJson } from "./http.js";
import { v4 as uuidv4 } from "uuid";

type SubmitBody = {
  payload?: Record<string, unknown>;
};

const callSystem = <TResponse>(
  method: "GET" | "POST",
  path: string,
  body?: unknown
): Promise<TResponse> => {
  const singleAttempt = (): Promise<TResponse> =>
    new Promise((resolve, reject) => {
      const url = new URL(path, config.systemBaseUrl);
      const bodyString = body ? JSON.stringify(body) : undefined;

      const req = httpRequest(
        {
          hostname: url.hostname,
          port: url.port,
          path: url.pathname,
          method,
          headers: bodyString
            ? {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(bodyString)
              }
            : undefined
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on("data", (chunk: Buffer) => chunks.push(chunk));
          res.on("end", () => {
            const raw = Buffer.concat(chunks).toString("utf8");
            const parsed = raw ? (JSON.parse(raw) as TResponse) : ({} as TResponse);
            resolve(parsed);
          });
        }
      );
      req.on("error", reject);
      if (bodyString) req.write(bodyString);
      req.end();
    });

  const maxAttempts = 5;
  const retryDelayMs = 300;

  const runWithRetry = async (): Promise<TResponse> => {
    let lastError: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await singleAttempt();
      } catch (error) {
        lastError = error;
        if (attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
        }
      }
    }
    throw lastError;
  };

  return runWithRetry();
};

const server = createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/health") {
      writeJson(res, 200, { ok: true, role: "super" });
      return;
    }

    if (req.method === "POST" && req.url === "/jobs") {
      const body = await readJsonBody<SubmitBody>(req);
      const now = Date.now();
      const jobId = uuidv4();
      const payload = body?.payload ?? {};
      const payloadKind =
        payload && typeof payload === "object" && !Array.isArray(payload) && "kind" in payload
          ? String((payload as Record<string, unknown>).kind ?? "")
          : "";
      console.log(
        `[agent-runtime:super] POST /jobs → system jobId=${jobId} submittedAt=${now} payloadKind=${payloadKind || "(none)"} payloadKeys=${Object.keys(payload).join(",")}`,
      );
      await callSystem("POST", "/internal/jobs", {
        jobId,
        submittedAt: now,
        payload,
      });

      writeJson(res, 202, {
        accepted: true,
        jobId,
        submittedAt: now,
        statusUrl: `/jobs/${jobId}`
      });
      return;
    }

    if (req.method === "GET" && req.url?.startsWith("/jobs/")) {
      const jobId = req.url.replace("/jobs/", "");
      const status = await callSystem<Record<string, unknown>>(
        "GET",
        `/internal/jobs/${jobId}`
      );
      writeJson(res, 200, status);
      return;
    }

    writeJson(res, 404, { error: "Not found" });
  } catch (error) {
    writeJson(res, 500, { error: "Super service error", details: String(error) });
  }
});

server.listen(config.superPort, () => {
  console.log(`super service listening on :${config.superPort}`);
  console.log(
    "[agent-runtime:super] Accepts POST /jobs only. Workflow Manager POST /api/v1/instances never hits this port.",
  );
});
