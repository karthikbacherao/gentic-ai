import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { verifyJwtHs256Payload } from "./jwt-hs256-verify";

function mintHs256(secret: string, payload: Record<string, unknown>): string {
  const header = { alg: "HS256", typ: "JWT" };
  const h = Buffer.from(JSON.stringify(header)).toString("base64url");
  const p = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signingInput = `${h}.${p}`;
  const sig = createHmac("sha256", secret).update(signingInput, "utf8").digest("base64url");
  return `${signingInput}.${sig}`;
}

describe("verifyJwtHs256Payload", () => {
  it("returns payload for valid token", () => {
    const secret = "s".repeat(32);
    const jwt = mintHs256(secret, { sub: "u1", exp: Math.floor(Date.now() / 1000) + 60 });
    const p = verifyJwtHs256Payload(jwt, secret);
    expect(p?.sub).toBe("u1");
  });

  it("rejects expired token", () => {
    const secret = "s".repeat(32);
    const jwt = mintHs256(secret, { exp: Math.floor(Date.now() / 1000) - 10 });
    expect(verifyJwtHs256Payload(jwt, secret)).toBeNull();
  });

  it("rejects wrong secret", () => {
    const jwt = mintHs256("a".repeat(32), { exp: Math.floor(Date.now() / 1000) + 60 });
    expect(verifyJwtHs256Payload(jwt, "b".repeat(32))).toBeNull();
  });
});
