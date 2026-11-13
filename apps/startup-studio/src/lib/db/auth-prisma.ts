import {
  decodeStoredString,
  encodeStringForStorage,
  hashSessionToken,
  normalizeEmail,
} from '@/lib/crypto';
import { emailHashLookupCandidates, resolveEmailHash } from '@/lib/crypto/email-hash';
import { userFieldCtx } from '@/lib/crypto/field-contexts';
import { getPrisma } from './client';
import type { AuthDatabaseService, SessionRecord, UserRecord } from './auth-types';
import type { DatabaseResponse } from './types';

function ok<T>(data: T): DatabaseResponse<T> {
  return { success: true, data };
}

function fail<T>(error: string): DatabaseResponse<T> {
  return { success: false, error };
}

function mapUser(row: {
  id: string;
  tenantId: string;
  userId: string;
  email: string;
  name: string;
  passwordHash: string;
  role: string;
  createdAt: Date;
  updatedAt: Date;
}): UserRecord {
  // Bind AAD to userId (stable), not row cuid — encrypt before id is known.
  const emailCtx = userFieldCtx(row.tenantId, row.userId, 'email');
  const nameCtx = userFieldCtx(row.tenantId, row.userId, 'name');
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    email: decodeStoredString(row.email, emailCtx),
    name: decodeStoredString(row.name, nameCtx),
    passwordHash: row.passwordHash,
    role: row.role,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapSession(row: {
  id: string;
  tenantId: string;
  userId: string;
  userPk: string;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
}): SessionRecord {
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    userPk: row.userPk,
    token: row.tokenHash,
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

export function createPrismaAuthService(): AuthDatabaseService {
  const prisma = getPrisma();

  return {
    async findUserByEmail(context, email) {
      try {
        const normalized = normalizeEmail(email);
        for (const emailHash of emailHashLookupCandidates(normalized)) {
          const row = await prisma.startupStudioUser.findUnique({
            where: {
              tenantId_emailHash: {
                tenantId: context.tenantId,
                emailHash,
              },
            },
          });
          if (row) return ok(mapUser(row));
        }
        return fail('User not found');
      } catch (error) {
        console.error('findUserByEmail error', error);
        return fail('Failed to look up user');
      }
    },

    async findUserByUserId(context) {
      try {
        const row = await prisma.startupStudioUser.findUnique({
          where: {
            tenantId_userId: {
              tenantId: context.tenantId,
              userId: context.userId,
            },
          },
        });
        if (!row) return fail('User not found');
        return ok(mapUser(row));
      } catch (error) {
        console.error('findUserByUserId error', error);
        return fail('Failed to look up user');
      }
    },

    async createUser(context, input) {
      try {
        const normalized = normalizeEmail(input.email);
        const emailHash = resolveEmailHash(normalized);
        const emailStored = encodeStringForStorage(
          normalized,
          userFieldCtx(context.tenantId, context.userId, 'email'),
        );
        const nameStored = encodeStringForStorage(
          input.name,
          userFieldCtx(context.tenantId, context.userId, 'name'),
        );
        const row = await prisma.startupStudioUser.create({
          data: {
            tenantId: context.tenantId,
            userId: context.userId,
            email: emailStored,
            emailHash,
            name: nameStored,
            passwordHash: input.passwordHash,
            role: input.role || 'founder',
          },
        });
        return ok(mapUser(row));
      } catch (error) {
        console.error('createUser error', error);
        return fail('Failed to create user');
      }
    },

    async updateUserPassword(context, passwordHash) {
      try {
        const row = await prisma.startupStudioUser.update({
          where: {
            tenantId_userId: { tenantId: context.tenantId, userId: context.userId },
          },
          data: { passwordHash },
        });
        return ok(mapUser(row));
      } catch (error) {
        console.error('updateUserPassword error', error);
        return fail('Failed to update password');
      }
    },

    async createSession(context, input) {
      try {
        const tokenHash = hashSessionToken(input.token);
        const row = await prisma.startupStudioSession.create({
          data: {
            tenantId: context.tenantId,
            userId: context.userId,
            userPk: input.userPk,
            tokenHash,
            expiresAt: input.expiresAt,
          },
        });
        return ok(mapSession(row));
      } catch (error) {
        console.error('createSession error', error);
        return fail('Failed to create session');
      }
    },

    async findSessionByToken(token) {
      try {
        const tokenHash = hashSessionToken(token);
        const row = await prisma.startupStudioSession.findUnique({ where: { tokenHash } });
        if (!row) return fail('Session not found');
        if (row.expiresAt.getTime() < Date.now()) {
          await prisma.startupStudioSession
            .delete({ where: { tokenHash } })
            .catch(() => undefined);
          return fail('Session expired');
        }
        return ok(mapSession(row));
      } catch (error) {
        console.error('findSessionByToken error', error);
        return fail('Failed to look up session');
      }
    },

    async deleteSessionByToken(token) {
      try {
        const tokenHash = hashSessionToken(token);
        await prisma.startupStudioSession.deleteMany({ where: { tokenHash } });
        return ok({ deleted: true });
      } catch (error) {
        console.error('deleteSessionByToken error', error);
        return fail('Failed to delete session');
      }
    },
  };
}
