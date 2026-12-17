import { getDatabaseService } from '@/lib/db';
import { createSessionToken, hashPassword, verifyPassword } from './password';
import { validateTenantId } from '@/lib/db/tenant-id';
import { getAppTenantId, getConfiguredSchemaName } from '@/lib/db/config';
import {
  resolveDemoUserEmail,
  resolveDemoUserId,
  resolveDemoUserName,
  resolveDemoUserPassword,
  STARTER_DEFAULT_ROLE,
} from '@/lib/constants';
import type { AuthUser } from './types';
import { SESSION_COOKIE, SESSION_TTL_MS } from './constants';

export type { AuthUser } from './types';
export { SESSION_COOKIE } from './constants';

function demoPassword(): string {
  return resolveDemoUserPassword();
}

/**
 * Ensure the configured demo operator exists and can authenticate with the
 * known demo password. Self-heals rows seeded with a broken custom scrypt
 * (Buffer-salt) hash that Cloud Agents sometimes invent.
 */
export async function ensureDemoUser(): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = getDatabaseService();
  const tenantId = getAppTenantId();
  const email = resolveDemoUserEmail().toLowerCase();
  const password = demoPassword();
  const existing = await db.findUserByEmail({ tenantId }, email);

  if (existing.success && existing.data) {
    if (verifyPassword(password, existing.data.passwordHash)) {
      return { ok: true };
    }
    const healed = await db.updateUserPasswordHash(
      { tenantId },
      email,
      hashPassword(password),
    );
    if (!healed.success) {
      return { ok: false, error: healed.error || 'Could not repair demo password hash' };
    }
    return { ok: true };
  }

  // Platform token / connectivity failures must surface — not look like "user missing".
  if (existing.error && isPlatformAuthError(existing.error)) {
    return { ok: false, error: existing.error };
  }

  const created = await db.createUser(
    { tenantId, userId: resolveDemoUserId() },
    {
      email,
      name: resolveDemoUserName(),
      passwordHash: hashPassword(password),
      role: STARTER_DEFAULT_ROLE,
    },
  );
  if (!created.success) {
    return { ok: false, error: created.error || 'Could not ensure demo user' };
  }
  return { ok: true };
}

function isPlatformAuthError(message: string): boolean {
  return /platform access token|unauthorized|Missing or invalid platform/i.test(message);
}

export async function signUp(input: {
  tenantId: string;
  email: string;
  password: string;
  name: string;
}): Promise<{ user: AuthUser; token: string } | { user: AuthUser } | { error: string; code: string }> {
  const tenant = validateLoginTenant(input.tenantId);
  if (tenant.ok === false) return { error: tenant.error, code: tenant.code };

  const email = input.email.trim().toLowerCase();
  if (!email || input.password.length < 8) {
    return { error: 'Email and a password of at least 8 characters are required', code: 'validation_error' };
  }

  const db = getDatabaseService();
  const existing = await db.findUserByEmail({ tenantId: tenant.tenantId }, email);
  if (existing.success) {
    return { error: 'An account with this email already exists for this tenant', code: 'user_exists' };
  }

  const created = await db.createUser(
    { tenantId: tenant.tenantId, userId: `user_${crypto.randomUUID()}` },
    {
      email,
      name: input.name.trim() || email,
      passwordHash: hashPassword(input.password),
    },
  );
  if (!created.success || !created.data) {
    return { error: created.error || 'Could not create user', code: 'db_error' };
  }

  const signedIn = await signIn({
    tenantId: tenant.tenantId,
    email,
    password: input.password,
  });
  if ('error' in signedIn) {
    return { user: toAuthUser(created.data) };
  }
  return signedIn;
}

export async function signIn(input: {
  tenantId: string;
  email: string;
  password: string;
}): Promise<{ user: AuthUser; token: string } | { error: string; code: string }> {
  const tenant = validateLoginTenant(input.tenantId);
  if (tenant.ok === false) return { error: tenant.error, code: tenant.code };

  const ensured = await ensureDemoUser();
  if (ensured.ok === false) {
    return {
      error: ensured.error,
      code: isPlatformAuthError(ensured.error) ? 'platform_error' : 'db_error',
    };
  }

  const db = getDatabaseService();
  const found = await db.findUserByEmail(
    { tenantId: tenant.tenantId },
    input.email.trim().toLowerCase(),
  );
  if (!found.success) {
    if (found.error && isPlatformAuthError(found.error)) {
      return { error: found.error, code: 'platform_error' };
    }
    return { error: 'Invalid tenant, email, or password', code: 'invalid_credentials' };
  }
  if (!found.data || !verifyPassword(input.password, found.data.passwordHash)) {
    return { error: 'Invalid tenant, email, or password', code: 'invalid_credentials' };
  }

  const token = createSessionToken();
  const session = await db.createSession(
    { tenantId: found.data.tenantId, userId: found.data.userId },
    { token, expiresAt: new Date(Date.now() + SESSION_TTL_MS), userPk: found.data.id },
  );
  if (!session.success) {
    return { error: session.error || 'Could not create session', code: 'db_error' };
  }

  return { user: toAuthUser(found.data), token };
}

export async function getUserForToken(token: string): Promise<AuthUser | null> {
  if (!token) return null;
  const db = getDatabaseService();
  const session = await db.findSessionByToken(token);
  if (!session.success || !session.data) return null;
  const user = await db.findUserByUserId({
    tenantId: session.data.tenantId,
    userId: session.data.userId,
  });
  if (!user.success || !user.data) return null;
  return toAuthUser(user.data);
}

export async function signOut(token: string): Promise<void> {
  if (!token) return;
  await getDatabaseService().deleteSessionByToken(token);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_TTL_MS / 1000,
  };
}

function validateLoginTenant(tenantId: string) {
  const appTenant = getAppTenantId();
  const options =
    tenantId.trim().toLowerCase() === appTenant.toLowerCase()
      ? { expectedSchemaName: getConfiguredSchemaName() }
      : undefined;
  return validateTenantId(tenantId, options);
}

function toAuthUser(row: {
  id: string;
  tenantId: string;
  userId: string;
  email: string;
  name: string;
  role: string;
}): AuthUser {
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    email: row.email,
    name: row.name,
    role: row.role,
  };
}
