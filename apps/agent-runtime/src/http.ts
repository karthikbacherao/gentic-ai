import type { IncomingMessage, ServerResponse } from "node:http";

export const readJsonBody = async <T>(
  req: IncomingMessage
): Promise<T | null> => {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  if (chunks.length === 0) return null;
  const raw = Buffer.concat(chunks).toString("utf8");
  return JSON.parse(raw) as T;
};

export const writeJson = (
  res: ServerResponse,
  statusCode: number,
  payload: unknown
): void => {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(body)
  });
  res.end(body);
};
