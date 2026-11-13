import { hashSessionToken, normalizeEmail } from '@/lib/crypto';
import type { AuthDatabaseService, SessionRecord, UserRecord } from './auth-types';
import type { DatabaseResponse } from './types';

const users = new Map<string, UserRecord>();
const sessions = new Map<string, SessionRecord>();

function userKey(tenantId: string, email: string) {
  return `${tenantId}::${normalizeEmail(email)}`;
}

function ok<T>(data: T): DatabaseResponse<T> {
  return { success: true, data };
}

function fail<T>(error: string): DatabaseResponse<T> {
  return { success: false, error };
}

function nowIso() {
  return new Date().toISOString();
}

export function resetAuthMemoryStore() {
  users.clear();
  sessions.clear();
}

export function createMemoryAuthService(): AuthDatabaseService {
  return {
    async findUserByEmail(context, email) {
      const row = users.get(userKey(context.tenantId, email));
      if (!row) return fail('User not found');
      return ok(row);
    },

    async findUserByUserId(context) {
      for (const row of users.values()) {
        if (row.tenantId === context.tenantId && row.userId === context.userId) {
          return ok(row);
        }
      }
      return fail('User not found');
    },

    async createUser(context, input) {
      const email = normalizeEmail(input.email);
      const key = userKey(context.tenantId, email);
      if (users.has(key)) return fail('User already exists');
      const stamp = nowIso();
      const row: UserRecord = {
        id: `usr_${crypto.randomUUID()}`,
        tenantId: context.tenantId,
        userId: context.userId,
        email,
        name: input.name,
        passwordHash: input.passwordHash,
        role: input.role || 'founder',
        createdAt: stamp,
        updatedAt: stamp,
      };
      users.set(key, row);
      return ok(row);
    },

    async updateUserPassword(context, passwordHash) {
      for (const [key, row] of users.entries()) {
        if (row.tenantId === context.tenantId && row.userId === context.userId) {
          const next = { ...row, passwordHash, updatedAt: nowIso() };
          users.set(key, next);
          return ok(next);
        }
      }
      return fail('User not found');
    },

    async createSession(context, input) {
      const tokenHash = hashSessionToken(input.token);
      const row: SessionRecord = {
        id: `sess_${crypto.randomUUID()}`,
        tenantId: context.tenantId,
        userId: context.userId,
        userPk: input.userPk,
        token: tokenHash,
        expiresAt: input.expiresAt.toISOString(),
        createdAt: nowIso(),
      };
      sessions.set(tokenHash, row);
      return ok(row);
    },

    async findSessionByToken(token) {
      const tokenHash = hashSessionToken(token);
      const row = sessions.get(tokenHash);
      if (!row) return fail('Session not found');
      if (new Date(row.expiresAt).getTime() < Date.now()) {
        sessions.delete(tokenHash);
        return fail('Session expired');
      }
      return ok(row);
    },

    async deleteSessionByToken(token) {
      sessions.delete(hashSessionToken(token));
      return ok({ deleted: true });
    },
  };
}
