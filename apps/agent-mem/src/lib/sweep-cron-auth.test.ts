import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { authorizeSweepCron } from './sweep-cron-auth';

describe('authorizeSweepCron', () => {
  const prev = { ...process.env };

  beforeEach(() => {
    process.env.REDIS_URL = 'redis://127.0.0.1:6379';
    process.env.AGENT_MEM_API_TOKEN = 'unit-test-master-token-xx';
    delete process.env.AGENT_MEM_SWEEP_CRON_SECRET;
    delete process.env.AGENT_MEM_SWEEP_CRON_SCOPE;
    delete process.env.AGENT_MEM_FIXED_TENANT_ID;
  });

  afterEach(() => {
    process.env = { ...prev };
  });

  it('returns used:false when secret unset', () => {
    const req = new Request('http://localhost/', {
      headers: {
        Authorization: 'Bearer cron-secret-16chars',
        'X-Tenant-Id': 't1',
      },
    });
    expect(authorizeSweepCron(req)).toEqual({ used: false });
  });

  it('returns used:true + auth when Bearer matches secret', () => {
    process.env.AGENT_MEM_SWEEP_CRON_SECRET = '0123456789abcdef';
    const req = new Request('http://localhost/', {
      headers: {
        Authorization: 'Bearer 0123456789abcdef',
        'X-Tenant-Id': 'tenant-a',
      },
    });
    const r = authorizeSweepCron(req);
    expect(r.used && 'auth' in r).toBe(true);
    if (r.used && 'auth' in r) {
      expect(r.auth.tenantId).toBe('tenant-a');
      expect(r.auth.authKind).toBe('cron');
      expect(r.auth.scopes.has('mem:sweep')).toBe(true);
      expect(r.auth.scopes.has('mem:*')).toBe(false);
    }
  });

  it('can elevate cron scope to wildcard when explicitly configured', () => {
    process.env.AGENT_MEM_SWEEP_CRON_SECRET = '0123456789abcdef';
    process.env.AGENT_MEM_SWEEP_CRON_SCOPE = 'mem:*';
    const req = new Request('http://localhost/', {
      headers: {
        Authorization: 'Bearer 0123456789abcdef',
        'X-Tenant-Id': 'tenant-a',
      },
    });
    const r = authorizeSweepCron(req);
    expect(r.used && 'auth' in r).toBe(true);
    if (r.used && 'auth' in r) {
      expect(r.auth.scopes.has('mem:*')).toBe(true);
    }
  });

  it('returns used:false when Bearer does not match (fall through to normal auth)', () => {
    process.env.AGENT_MEM_SWEEP_CRON_SECRET = '0123456789abcdef';
    const req = new Request('http://localhost/', {
      headers: {
        Authorization: 'Bearer wrong',
        'X-Tenant-Id': 'tenant-a',
      },
    });
    expect(authorizeSweepCron(req)).toEqual({ used: false });
  });
});
