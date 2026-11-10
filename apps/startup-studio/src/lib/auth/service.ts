import {
  APP_DEFAULT_ROLE,
  resolveAppTenantId,
  resolveDemoPassword,
  resolveDemoUserEmail,
  resolveDemoUserId,
  resolveDemoUserName,
} from '@/lib/constants';
import { getAuthDatabaseService } from '@/lib/db';
import { ensureFounderStageProgress } from '@/lib/founder-fit/progress';
import { SESSION_TTL_MS } from './constants';
import { createSessionToken, hashPassword, verifyPassword } from './password';
import type { AuthUser } from './types';

export type { AuthUser } from './types';
export { SESSION_COOKIE } from './constants';

export async function ensureDemoUser(): Promise<void> {
  const db = getAuthDatabaseService();
  const tenantId = resolveAppTenantId();
  const email = resolveDemoUserEmail().toLowerCase();
  const existing = await db.findUserByEmail({ tenantId }, email);
  if (existing.success) {
    await ensureFounderStageProgress(tenantId, existing.data.userId);
    return;
  }

  const created = await db.createUser(
    { tenantId, userId: resolveDemoUserId() },
    {
      email,
      name: resolveDemoUserName(),
      passwordHash: hashPassword(resolveDemoPassword()),
      role: APP_DEFAULT_ROLE,
    },
  );
  if (created.success) {
    await ensureFounderStageProgress(tenantId, created.data.userId);
  }
}

export async function signIn(input: {
  tenantId: string;
  email: string;
  password: string;
}): Promise<{ user: AuthUser; token: string } | { error: string; code: string }> {
  const tenantId = input.tenantId.trim();
  const appTenant = resolveAppTenantId();
  if (!tenantId || tenantId.toLowerCase() !== appTenant.toLowerCase()) {
    return { error: 'Invalid tenant, email, or password', code: 'invalid_credentials' };
  }

  await ensureDemoUser();
  const db = getAuthDatabaseService();
  const found = await db.findUserByEmail({ tenantId: appTenant }, input.email.trim().toLowerCase());
  if (!found.success || !found.data || !verifyPassword(input.password, found.data.passwordHash)) {
    return { error: 'Invalid tenant, email, or password', code: 'invalid_credentials' };
  }

  const token = createSessionToken();
  const session = await db.createSession(
    { tenantId: found.data.tenantId, userId: found.data.userId },
    { token, expiresAt: new Date(Date.now() + SESSION_TTL_MS), userPk: found.data.id },
  );
  if (!session.success) {
    return { error: ('error' in session && session.error) || 'Could not create session', code: 'db_error' };
  }

  await ensureFounderStageProgress(found.data.tenantId, found.data.userId);
  return { user: toAuthUser(found.data), token };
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
