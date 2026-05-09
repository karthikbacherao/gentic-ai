import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { createHmac } from 'node:crypto';
import { requireMemRequestAuth } from './mem-auth';
import { MEM_SCOPE } from './mem-scopes';

function mintHs256(secret: string, payload: Record<string, unknown>): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signingInput = `${h}.${p}`;
  const sig = createHmac('sha256', secret).update(signingInput, 'utf8').digest('base64url');
  return `${signingInput}.${sig}`;
}

describe('requireMemRequestAuth', () => {
  const prev = { ...process.env };

  beforeEach(() => {
    process.env.REDIS_URL = 'redis://127.0.0.1:6379';
    process.env.AGENT_MEM_API_TOKEN = 'unit-test-master-token-xx';
    delete process.env.AGENT_MEM_JWT_HS256_SECRET;
    delete process.env.AGENT_MEM_JWT_ISSUER;
    delete process.env.AGENT_MEM_JWT_AUDIENCE;
    delete process.env.AGENT_MEM_ALLOWED_SCOPES;
    delete process.env.AGENT_MEM_FIXED_TENANT_ID;
  });

  afterEach(() => {
    process.env = { ...prev };
  });

  it('accepts static API token bearer', () => {
    const req = new Request('http://localhost/api', {
      headers: {
        Authorization: 'Bearer unit-test-master-token-xx',
        'X-Tenant-Id': 'acme',
      },
    });
    const r = requireMemRequestAuth(req);
    if ('response' in r) throw new Error(`unexpected ${r.response.status}`);
    expect(r.tenantId).toBe('acme');
    expect(r.authKind).toBe('static');
    expect(r.scopes.has(MEM_SCOPE.WILDCARD)).toBe(true);
  });

  it('accepts JWT when AGENT_MEM_JWT_HS256_SECRET is set', () => {
    const secret = '0123456789abcdef0123456789abcdef';
    process.env.AGENT_MEM_JWT_HS256_SECRET = secret;
    const jwt = mintHs256(secret, {
      tenantId: 'acme',
      scope: `${MEM_SCOPE.QUERY}`,
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    const req = new Request('http://localhost/api', {
      headers: {
        Authorization: `Bearer ${jwt}`,
        'X-Tenant-Id': 'acme',
      },
    });
    const r = requireMemRequestAuth(req);
    if ('response' in r) throw new Error(`unexpected ${r.response.status}`);
    expect(r.authKind).toBe('jwt');
    expect(r.scopes.has(MEM_SCOPE.QUERY)).toBe(true);
    expect(r.scopes.has(MEM_SCOPE.WRITE)).toBe(false);
  });

  it('403 when JWT tenantId does not match X-Tenant-Id', () => {
    const secret = '0123456789abcdef0123456789abcdef';
    process.env.AGENT_MEM_JWT_HS256_SECRET = secret;
    const jwt = mintHs256(secret, {
      tenantId: 'other',
      scope: MEM_SCOPE.QUERY,
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    const req = new Request('http://localhost/api', {
      headers: {
        Authorization: `Bearer ${jwt}`,
        'X-Tenant-Id': 'acme',
      },
    });
    const r = requireMemRequestAuth(req);
    if (!('response' in r)) throw new Error('expected failure response');
    expect(r.response.status).toBe(403);
  });

  it('scopes are capped by AGENT_MEM_ALLOWED_SCOPES for JWT', () => {
    process.env.AGENT_MEM_ALLOWED_SCOPES = `${MEM_SCOPE.READ},${MEM_SCOPE.QUERY}`;
    const secret = '0123456789abcdef0123456789abcdef';
    process.env.AGENT_MEM_JWT_HS256_SECRET = secret;
    const jwt = mintHs256(secret, {
      tenant_id: 'acme',
      scopes: ['mem:*'],
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    const req = new Request('http://localhost/api', {
      headers: {
        Authorization: `Bearer ${jwt}`,
        'X-Tenant-Id': 'acme',
      },
    });
    const r = requireMemRequestAuth(req);
    if ('response' in r) throw new Error(`unexpected ${r.response.status}`);
    expect(r.authKind).toBe('jwt');
    expect(r.scopes.has(MEM_SCOPE.READ)).toBe(true);
    expect(r.scopes.has(MEM_SCOPE.QUERY)).toBe(true);
    expect(r.scopes.has(MEM_SCOPE.WILDCARD)).toBe(false);
    expect(r.scopes.size).toBe(2);
  });

  it('enforces optional JWT iss and aud bindings when configured', () => {
    const secret = '0123456789abcdef0123456789abcdef';
    process.env.AGENT_MEM_JWT_HS256_SECRET = secret;
    process.env.AGENT_MEM_JWT_ISSUER = 'https://issuer.example';
    process.env.AGENT_MEM_JWT_AUDIENCE = 'agent-mem-api';

    const good = mintHs256(secret, {
      tenantId: 'acme',
      scope: MEM_SCOPE.QUERY,
      iss: 'https://issuer.example',
      aud: ['other-aud', 'agent-mem-api'],
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    const reqGood = new Request('http://localhost/api', {
      headers: { Authorization: `Bearer ${good}`, 'X-Tenant-Id': 'acme' },
    });
    const rGood = requireMemRequestAuth(reqGood);
    if ('response' in rGood) throw new Error(`unexpected ${rGood.response.status}`);
    expect(rGood.authKind).toBe('jwt');

    const badAud = mintHs256(secret, {
      tenantId: 'acme',
      scope: MEM_SCOPE.QUERY,
      iss: 'https://issuer.example',
      aud: 'wrong-aud',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    const reqBadAud = new Request('http://localhost/api', {
      headers: { Authorization: `Bearer ${badAud}`, 'X-Tenant-Id': 'acme' },
    });
    const rBadAud = requireMemRequestAuth(reqBadAud);
    if (!('response' in rBadAud)) throw new Error('expected aud mismatch failure');
    expect(rBadAud.response.status).toBe(403);
  });
});
