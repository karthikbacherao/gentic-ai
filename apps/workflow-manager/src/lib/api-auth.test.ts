import { createHmac } from 'node:crypto';
import { NextRequest } from 'next/server';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import {
  assertCanMutate,
  assertInternalMetricsAuthorized,
  assertMutatingTenantIdAllowed,
  assertWorkflowCompletionAuthorized,
  isWorkflowManagerBearerAuthorized,
} from './api-auth';

function mintHs256(secret: string, payload: Record<string, unknown>): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signingInput = `${h}.${p}`;
  const sig = createHmac('sha256', secret).update(signingInput, 'utf8').digest('base64url');
  return `${signingInput}.${sig}`;
}

describe('api-auth (W4 JWT + static Bearer)', () => {
  const prev = { ...process.env };

  beforeEach(() => {
    delete process.env.WORKFLOW_MANAGER_API_TOKEN;
    delete process.env.WORKFLOW_MANAGER_JWT_HS256_SECRET;
    delete process.env.WORKFLOW_MANAGER_JWT_ISSUER;
    delete process.env.WORKFLOW_MANAGER_JWT_AUDIENCE;
    delete process.env.WORKFLOW_MANAGER_METRICS_SCRAPE_TOKEN;
    delete process.env.WORKFLOW_MANAGER_MUTATING_TENANT_IDS;
  });

  afterEach(() => {
    process.env = { ...prev };
  });

  it('allows all requests when no auth is configured', () => {
    const req = new NextRequest('http://localhost/api/v1/instances', { method: 'POST' });
    expect(isWorkflowManagerBearerAuthorized(req)).toBe(true);
    expect(assertCanMutate(req)).toBeNull();
  });

  it('accepts static Bearer when WORKFLOW_MANAGER_API_TOKEN is set', () => {
    process.env.WORKFLOW_MANAGER_API_TOKEN = 'wm-static-secret';
    const req = new NextRequest('http://localhost/api/v1/instances', {
      headers: { Authorization: 'Bearer wm-static-secret' },
    });
    expect(isWorkflowManagerBearerAuthorized(req)).toBe(true);
    expect(assertCanMutate(req)).toBeNull();
  });

  it('rejects wrong static Bearer', () => {
    process.env.WORKFLOW_MANAGER_API_TOKEN = 'wm-static-secret';
    const req = new NextRequest('http://localhost/api/v1/instances', {
      headers: { Authorization: 'Bearer other' },
    });
    expect(isWorkflowManagerBearerAuthorized(req)).toBe(false);
    expect(assertCanMutate(req)?.status).toBe(401);
  });

  it('accepts HS256 JWT when WORKFLOW_MANAGER_JWT_HS256_SECRET is set', () => {
    const secret = 'j'.repeat(32);
    process.env.WORKFLOW_MANAGER_JWT_HS256_SECRET = secret;
    const jwt = mintHs256(secret, { sub: 'svc', exp: Math.floor(Date.now() / 1000) + 120 });
    const req = new NextRequest('http://localhost/api/v1/instances', {
      headers: { Authorization: `Bearer ${jwt}` },
    });
    expect(isWorkflowManagerBearerAuthorized(req)).toBe(true);
    expect(assertCanMutate(req)).toBeNull();
  });

  it('accepts JWT when both static token and JWT secret are configured', () => {
    process.env.WORKFLOW_MANAGER_API_TOKEN = 'wm-static-secret';
    const secret = 'j'.repeat(32);
    process.env.WORKFLOW_MANAGER_JWT_HS256_SECRET = secret;
    const jwt = mintHs256(secret, { exp: Math.floor(Date.now() / 1000) + 120 });
    const req = new NextRequest('http://localhost/api/v1/instances', {
      headers: { Authorization: `Bearer ${jwt}` },
    });
    expect(isWorkflowManagerBearerAuthorized(req)).toBe(true);
  });

  it('enforces optional iss and aud on JWT', () => {
    const secret = 'j'.repeat(32);
    process.env.WORKFLOW_MANAGER_JWT_HS256_SECRET = secret;
    process.env.WORKFLOW_MANAGER_JWT_ISSUER = 'https://wm.example';
    process.env.WORKFLOW_MANAGER_JWT_AUDIENCE = 'wm-api';
    const good = mintHs256(secret, {
      exp: Math.floor(Date.now() / 1000) + 120,
      iss: 'https://wm.example',
      aud: 'wm-api',
    });
    const reqGood = new NextRequest('http://localhost/', {
      headers: { Authorization: `Bearer ${good}` },
    });
    expect(isWorkflowManagerBearerAuthorized(reqGood)).toBe(true);

    const bad = mintHs256(secret, {
      exp: Math.floor(Date.now() / 1000) + 120,
      iss: 'https://other.example',
      aud: 'wm-api',
    });
    const reqBad = new NextRequest('http://localhost/', {
      headers: { Authorization: `Bearer ${bad}` },
    });
    expect(isWorkflowManagerBearerAuthorized(reqBad)).toBe(false);
  });

  it('assertWorkflowCompletionAuthorized allows HITL resume without Bearer when auth is configured', () => {
    process.env.WORKFLOW_MANAGER_API_TOKEN = 'wm-static-secret';
    const req = new NextRequest('http://localhost/api/v1/workflow-completions', { method: 'POST' });
    const gate = assertWorkflowCompletionAuthorized(req, {
      type: 'HITL_RESOLVED',
      stepId: 'approve',
      resumeToken: 'tok',
    });
    expect(gate).toBeNull();
  });

  it('assertWorkflowCompletionAuthorized rejects non-HITL when auth is configured and no Bearer', () => {
    process.env.WORKFLOW_MANAGER_JWT_HS256_SECRET = 'j'.repeat(32);
    const req = new NextRequest('http://localhost/api/v1/workflow-completions', { method: 'POST' });
    const gate = assertWorkflowCompletionAuthorized(req, {
      type: 'STEP_COMPLETED',
      stepId: 's1',
      resumeToken: null,
    });
    expect(gate?.status).toBe(401);
  });

  it('assertInternalMetricsAuthorized allows X-WM-Metrics-Token when scrape token is configured', () => {
    process.env.WORKFLOW_MANAGER_METRICS_SCRAPE_TOKEN = 'scrape-secret-xyz';
    process.env.WORKFLOW_MANAGER_API_TOKEN = 'wm-static-secret';
    const ok = new NextRequest('http://localhost/internal/metrics', {
      headers: { 'X-WM-Metrics-Token': 'scrape-secret-xyz' },
    });
    expect(assertInternalMetricsAuthorized(ok)).toBeNull();
  });

  it('assertInternalMetricsAuthorized rejects wrong metrics token when scrape token is configured', () => {
    process.env.WORKFLOW_MANAGER_METRICS_SCRAPE_TOKEN = 'scrape-secret-xyz';
    process.env.WORKFLOW_MANAGER_API_TOKEN = 'wm-static-secret';
    const bad = new NextRequest('http://localhost/internal/metrics', {
      headers: { 'X-WM-Metrics-Token': 'wrong' },
    });
    expect(assertInternalMetricsAuthorized(bad)?.status).toBe(401);
  });

  it('assertInternalMetricsAuthorized falls back to Bearer when scrape token unset', () => {
    process.env.WORKFLOW_MANAGER_API_TOKEN = 'wm-static-secret';
    const ok = new NextRequest('http://localhost/', {
      headers: { Authorization: 'Bearer wm-static-secret' },
    });
    expect(assertInternalMetricsAuthorized(ok)).toBeNull();
  });
});

describe('assertMutatingTenantIdAllowed (W4 tenant allowlist)', () => {
  beforeEach(() => {
    delete process.env.WORKFLOW_MANAGER_MUTATING_TENANT_IDS;
  });

  afterEach(() => {
    delete process.env.WORKFLOW_MANAGER_MUTATING_TENANT_IDS;
  });

  it('returns null when allowlist env is unset', () => {
    expect(assertMutatingTenantIdAllowed('any-tenant', 'cid')).toBeNull();
  });

  it('returns null when tenant is in allowlist', () => {
    process.env.WORKFLOW_MANAGER_MUTATING_TENANT_IDS = 'a, b';
    expect(assertMutatingTenantIdAllowed('b', 'cid')).toBeNull();
  });

  it('returns 403 when tenant is not in allowlist', () => {
    process.env.WORKFLOW_MANAGER_MUTATING_TENANT_IDS = 'only-me';
    const res = assertMutatingTenantIdAllowed('other', 'corr-1');
    expect(res?.status).toBe(403);
  });
});
