import { beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as signup } from '@/app/api/auth/signup/route';
import { POST as logout } from '@/app/api/auth/logout/route';
import { GET as session } from '@/app/api/auth/session/route';
import { GET as listItems, POST as createItem } from '@/app/api/items/route';
import { getDatabaseService, resetMemoryDatabaseForTests } from '@/lib/db';
import { SESSION_COOKIE } from '@/lib/auth/constants';
import { hashPasswordWithBufferSaltFootgun } from '@/lib/auth/password';
import { resolveDemoUserEmail, resolveDemoUserId, resolveDemoUserName } from '@/lib/constants';

function jsonRequest(path: string, init?: RequestInit) {
  return new NextRequest(`http://starter.test${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(init?.headers || {}),
    },
  });
}

function cookieFrom(response: Response): string {
  const header = response.headers.get('set-cookie') || '';
  const match = header.match(new RegExp(`${SESSION_COOKIE}=([^;]+)`));
  return match?.[1] || '';
}

describe('auth API integration (ST-IT-AUTH)', () => {
  beforeEach(() => {
    resetMemoryDatabaseForTests();
  });

  it('ST-IT-AUTH-001: signs in the demo user for the app tenant', async () => {
    const response = await login(
      jsonRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          tenantId: 'gentic-starter',
          email: 'demo@example.com',
          password: 'demo-password',
        }),
      }),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.user.tenantId).toBe('gentic-starter');
    expect(body.user.email).toBe('demo@example.com');
    expect(cookieFrom(response)).toHaveLength(64);
  });

  it('ST-IT-AUTH-001b: self-heals demo users seeded with Buffer-salt scrypt hashes', async () => {
    const db = getDatabaseService();
    const email = resolveDemoUserEmail().toLowerCase();
    await db.createUser(
      { tenantId: 'gentic-starter', userId: resolveDemoUserId() },
      {
        email,
        name: resolveDemoUserName(),
        passwordHash: hashPasswordWithBufferSaltFootgun('demo-password'),
        role: 'admin',
      },
    );

    const response = await login(
      jsonRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          tenantId: 'gentic-starter',
          email,
          password: 'demo-password',
        }),
      }),
    );
    expect(response.status).toBe(200);
    expect((await response.json()).user.email).toBe(email);

    const after = await db.findUserByEmail({ tenantId: 'gentic-starter' }, email);
    expect(after.success).toBe(true);
    // Hash must have been rewritten to the canonical hashPassword format.
    const { verifyPassword } = await import('@/lib/auth/password');
    expect(verifyPassword('demo-password', after.data!.passwordHash)).toBe(true);
  });

  it('ST-IT-AUTH-002: rejects reserved tenant ids on login', async () => {
    const response = await login(
      jsonRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          tenantId: 'askable',
          email: 'demo@example.com',
          password: 'demo-password',
        }),
      }),
    );
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.code).toBe('reserved');
  });

  it('ST-IT-AUTH-003: session cookie scopes items and signs out', async () => {
    const signedIn = await login(
      jsonRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          tenantId: 'gentic-starter',
          email: 'demo@example.com',
          password: 'demo-password',
        }),
      }),
    );
    const token = cookieFrom(signedIn);
    const cookieHeader = { cookie: `${SESSION_COOKIE}=${token}` };

    const me = await session(jsonRequest('/api/auth/session', { headers: cookieHeader }));
    expect(me.status).toBe(200);

    const created = await createItem(
      jsonRequest('/api/items', {
        method: 'POST',
        headers: cookieHeader,
        body: JSON.stringify({ title: 'Session item' }),
      }),
    );
    expect(created.status).toBe(201);
    expect((await created.json()).item.tenantId).toBe('gentic-starter');

    const listed = await listItems(jsonRequest('/api/items', { headers: cookieHeader }));
    expect((await listed.json()).items).toHaveLength(1);

    await logout(jsonRequest('/api/auth/logout', { method: 'POST', headers: cookieHeader }));
    const after = await session(jsonRequest('/api/auth/session', { headers: cookieHeader }));
    expect(after.status).toBe(401);
  });

  it('ST-IT-AUTH-004: signup is unique per tenant', async () => {
    const created = await signup(
      jsonRequest('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          tenantId: 'acme-ops',
          email: 'owner@acme.test',
          password: 'password123',
          name: 'Acme Owner',
        }),
      }),
    );
    expect(created.status).toBe(201);

    const duplicate = await signup(
      jsonRequest('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          tenantId: 'acme-ops',
          email: 'owner@acme.test',
          password: 'password123',
          name: 'Acme Owner',
        }),
      }),
    );
    expect(duplicate.status).toBe(409);

    const otherTenant = await signup(
      jsonRequest('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          tenantId: 'beta-ops',
          email: 'owner@acme.test',
          password: 'password123',
          name: 'Beta Owner',
        }),
      }),
    );
    expect(otherTenant.status).toBe(201);
  });
});
