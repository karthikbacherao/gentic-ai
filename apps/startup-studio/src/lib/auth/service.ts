import {
  APP_DEFAULT_ROLE,
  resolveAppTenantId,
  resolveDemoPassword,
  resolveDemoUserEmail,
  resolveDemoUserId,
  resolveDemoUserName,
} from '@/lib/constants';
import { assertEncryptionReady } from '@/lib/crypto/config';
import { EncryptionConfigError } from '@/lib/crypto/types';
import { getAuthDatabaseService } from '@/lib/db';
import { ensureFounderStageProgress } from '@/lib/founder-fit/progress';
import { SESSION_TTL_MS } from './constants';
import { createSessionToken, hashPassword, verifyPassword } from './password';
import type { AuthUser } from './types';

export type { AuthUser } from './types';
export { SESSION_COOKIE } from './constants';

export async function ensureDemoUser(): Promise<void> {
  assertEncryptionReady();
  const db = getAuthDatabaseService();
  const tenantId = resolveAppTenantId();
  const email = resolveDemoUserEmail().toLowerCase();
  const demoPassword = resolveDemoPassword();
  const existing = await db.findUserByEmail({ tenantId }, email);
  if (existing.success) {
    if (!verifyPassword(demoPassword, existing.data.passwordHash)) {
      await db.updateUserPassword(
        { tenantId, userId: existing.data.userId },
        hashPassword(demoPassword),
      );
    }
    await ensureFounderStageProgress(tenantId, existing.data.userId);
    return;
  }

  const created = await db.createUser(
    { tenantId, userId: resolveDemoUserId() },
    {
      email,
      name: resolveDemoUserName(),
      passwordHash: hashPassword(demoPassword),
      role: APP_DEFAULT_ROLE,
    },
  );
  if (created.success) {
    await ensureFounderStageProgress(tenantId, created.data.userId);
  }
}

const MIN_PASSWORD_LENGTH = 8;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function defaultNameFromEmail(email: string): string {
  const local = email.split('@')[0]?.trim() || 'Founder';
  return local
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .slice(0, 80);
}

async function createSessionForUser(user: {
  id: string;
  tenantId: string;
  userId: string;
  email: string;
  name: string;
  role: string;
}): Promise<{ user: AuthUser; token: string } | { error: string; code: string }> {
  const db = getAuthDatabaseService();
  const token = createSessionToken();
  const session = await db.createSession(
    { tenantId: user.tenantId, userId: user.userId },
    { token, expiresAt: new Date(Date.now() + SESSION_TTL_MS), userPk: user.id },
  );
  if (!session.success) {
    return { error: ('error' in session && session.error) || 'Could not create session', code: 'db_error' };
  }

  await ensureFounderStageProgress(user.tenantId, user.userId);
  return { user: toAuthUser(user), token };
}

export async function signIn(input: {
  tenantId: string;
  email: string;
  password: string;
}): Promise<{ user: AuthUser; token: string } | { error: string; code: string }> {
  const tenantId = input.tenantId.trim();
  const appTenant = resolveAppTenantId();
  if (!tenantId || tenantId.toLowerCase() !== appTenant.toLowerCase()) {
    return { error: 'Invalid email or password', code: 'invalid_credentials' };
  }

  try {
    await ensureDemoUser();
  } catch (error) {
    if (error instanceof EncryptionConfigError) {
      return { error: error.message, code: 'encryption_misconfigured' };
    }
    throw error;
  }
  const db = getAuthDatabaseService();
  const found = await db.findUserByEmail({ tenantId: appTenant }, normalizeEmail(input.email));
  if (!found.success || !found.data || !verifyPassword(input.password, found.data.passwordHash)) {
    return { error: 'Invalid email or password', code: 'invalid_credentials' };
  }

  return createSessionForUser(found.data);
}

export async function signUp(input: {
  tenantId: string;
  email: string;
  password: string;
  name?: string;
}): Promise<{ user: AuthUser; token: string } | { error: string; code: string }> {
  const tenantId = input.tenantId.trim();
  const appTenant = resolveAppTenantId();
  if (!tenantId || tenantId.toLowerCase() !== appTenant.toLowerCase()) {
    return { error: 'Invalid signup request', code: 'invalid_tenant' };
  }

  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) {
    return { error: 'Enter a valid email address', code: 'invalid_email' };
  }
  if (input.password.length < MIN_PASSWORD_LENGTH) {
    return {
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
      code: 'weak_password',
    };
  }

  const db = getAuthDatabaseService();
  const existing = await db.findUserByEmail({ tenantId: appTenant }, email);
  if (existing.success && existing.data) {
    return { error: 'An account with this email already exists', code: 'email_taken' };
  }

  const name = input.name?.trim() || defaultNameFromEmail(email);
  const userId = `user_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const created = await db.createUser(
    { tenantId: appTenant, userId },
    {
      email,
      name,
      passwordHash: hashPassword(input.password),
      role: APP_DEFAULT_ROLE,
    },
  );
  if (!created.success || !created.data) {
    return {
      error: ('error' in created && created.error) || 'Could not create account',
      code: 'db_error',
    };
  }

  return createSessionForUser(created.data);
}

export async function getUserForToken(token: string): Promise<AuthUser | null> {
  if (!token) return null;
  const db = getAuthDatabaseService();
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
  await getAuthDatabaseService().deleteSessionByToken(token);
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
