import { createHmac, timingSafeEqual } from "node:crypto";

function bufferFromBase64UrlSegment(s: string): Buffer {
  return Buffer.from(s, "base64url");
}

function jsonFromBase64Url<T>(b64UrlSegment: string): T | null {
  try {
    const raw = bufferFromBase64UrlSegment(b64UrlSegment).toString("utf8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

type JwtHeaderShape = { alg?: string };

/**
 * Validates HS256 signature and **`exp`**, returns payload or **`null`**.
 * Shared by services that accept **`Authorization: Bearer <jwt>`** (e.g. agent-mem, workflow-manager).
 */
export function verifyJwtHs256Payload(token: string, secret: string): Record<string, unknown> | null {
  const trimmed = token.trim();
  const parts = trimmed.split(".");
  if (parts.length !== 3) return null;
  const headerPart = parts[0]!;
  const payloadPart = parts[1]!;
  const sigPart = parts[2]!;
  const headerJson = jsonFromBase64Url<JwtHeaderShape>(headerPart);
  if (!headerJson || headerJson.alg !== "HS256") return null;

  const signingInput = `${headerPart}.${payloadPart}`;
  const expected = createHmac("sha256", secret).update(signingInput, "utf8").digest();
  let got: Buffer;
  try {
    got = bufferFromBase64UrlSegment(sigPart);
  } catch {
    return null;
  }
  if (expected.length !== got.length) return null;
  if (!timingSafeEqual(expected, got)) return null;

  const payloadJson = jsonFromBase64Url<Record<string, unknown>>(payloadPart);
  if (!payloadJson) return null;

  const exp = payloadJson.exp;
  if (typeof exp === "number" && Number.isFinite(exp)) {
    if (Date.now() >= exp * 1000) return null;
  }

  return payloadJson;
}
