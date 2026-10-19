import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { PlatformAccessContext, PlatformService } from './types';
import { PLATFORM_SERVICES } from './types';

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const TOKEN_PREFIX = 'gpt_v1.';

type TokenPayload = {
  v: 1;
  jti: string;
  tid: string;
  sch: string;
  uid: string;
  em?: string;
  rol?: string;
  svc: PlatformService[];
  exp: number;
};

const globalStore = globalThis as typeof globalThis & {
  /** Best-effort revoke list (jti). Not shared across Cloud Run instances. */
  __genticPlatformRevokedJtis?: Set<string>;
};

function revokedJtis(): Set<string> {
  if (!globalStore.__genticPlatformRevokedJtis) {
    globalStore.__genticPlatformRevokedJtis = new Set();
  }
  return globalStore.__genticPlatformRevokedJtis;
}

function signingSecret(): string {
  const secret =
    process.env.PLATFORM_TOKEN_SECRET?.trim() || process.env.PLATFORM_PROVISION_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === 'test' || process.env.VITEST === 'true') {
    return 'test-platform-token-secret';
  }
  throw new Error(
    'PLATFORM_TOKEN_SECRET or PLATFORM_PROVISION_SECRET is required to mint/verify platform access tokens',
  );
}

function b64urlJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
}

function signPayload(payloadB64: string): string {
  return createHmac('sha256', signingSecret()).update(payloadB64).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function isPlatformService(value: unknown): value is PlatformService {
  return typeof value === 'string' && (PLATFORM_SERVICES as readonly string[]).includes(value);
}

/**
 * Mint a tenant-scoped platform access token.
 * Tokens are HMAC-signed (not stored in process memory) so they survive Cloud Run
 * multi-instance routing and redeploys. Format: `gpt_v1.<payload>.<sig>`.
 */
export function createPlatformAccessToken(input: {
  tenantId: string;
  schemaName: string;
  userId: string;
  email?: string;
  role?: string;
  services: PlatformService[];
  ttlMs?: number;
}): { accessToken: string; expiresAt: string; tokenId: string } {
  const jti = `ptk_${randomBytes(12).toString('hex')}`;
  const expiresAtMs = Date.now() + (input.ttlMs ?? TOKEN_TTL_MS);
  const payload: TokenPayload = {
    v: 1,
    jti,
    tid: input.tenantId,
    sch: input.schemaName,
    uid: input.userId,
    em: input.email,
    rol: input.role,
    svc: input.services,
    exp: expiresAtMs,
  };
  const payloadB64 = b64urlJson(payload);
  const accessToken = `${TOKEN_PREFIX}${payloadB64}.${signPayload(payloadB64)}`;
  return {
    accessToken,
    expiresAt: new Date(expiresAtMs).toISOString(),
    tokenId: jti,
  };
}

export function resolvePlatformAccessToken(token: string): PlatformAccessContext | null {
  const trimmed = token.trim();
  if (!trimmed.startsWith(TOKEN_PREFIX)) {
    // Legacy in-memory `gpt_<hex>` tokens are no longer resolvable after redeploy.
    return null;
  }

  const body = trimmed.slice(TOKEN_PREFIX.length);
  const dot = body.lastIndexOf('.');
  if (dot <= 0) return null;
  const payloadB64 = body.slice(0, dot);
  const sig = body.slice(dot + 1);
  if (!payloadB64 || !sig) return null;

  let expected: string;
  try {
    expected = signPayload(payloadB64);
  } catch {
    return null;
  }
  if (!safeEqual(sig, expected)) return null;

  let payload: TokenPayload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as TokenPayload;
  } catch {
    return null;
  }

  if (payload.v !== 1) return null;
  if (!payload.jti || !payload.tid || !payload.sch || !payload.uid) return null;
  if (!Array.isArray(payload.svc) || !payload.svc.every(isPlatformService)) return null;
  if (typeof payload.exp !== 'number' || payload.exp <= Date.now()) return null;
  if (revokedJtis().has(payload.jti)) return null;

  return {
    tenantId: payload.tid,
    schemaName: payload.sch,
    userId: payload.uid,
    email: payload.em,
    role: payload.rol,
    services: payload.svc,
    tokenId: payload.jti,
  };
}

export function revokePlatformAccessToken(token: string): void {
  const context = resolvePlatformAccessToken(token);
  if (context?.tokenId) {
    revokedJtis().add(context.tokenId);
  }
}

/** Test helper */
export function resetPlatformAccessTokensForTests(): void {
  revokedJtis().clear();
}
