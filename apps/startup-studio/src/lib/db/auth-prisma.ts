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
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    email: row.email,
    name: row.name,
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
  token: string;
  expiresAt: Date;
  createdAt: Date;
}): SessionRecord {
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    userPk: row.userPk,
    token: row.token,
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

export function createPrismaAuthService(): AuthDatabaseService {
  const prisma = getPrisma();

  return {
    async findUserByEmail(context, email) {
      try {
        const row = await prisma.startupStudioUser.findUnique({
          where: {
            tenantId_email: {
              tenantId: context.tenantId,
              email: email.trim().toLowerCase(),
            },
          },
        });
        if (!row) return fail('User not found');
        return ok(mapUser(row));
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
        const row = await prisma.startupStudioUser.create({
          data: {
            tenantId: context.tenantId,
            userId: context.userId,
            email: input.email.trim().toLowerCase(),
            name: input.name,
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
        const row = await prisma.startupStudioSession.create({
          data: {
            tenantId: context.tenantId,
            userId: context.userId,
            userPk: input.userPk,
            token: input.token,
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
        const row = await prisma.startupStudioSession.findUnique({ where: { token } });
        if (!row) return fail('Session not found');
        if (row.expiresAt.getTime() < Date.now()) {
          await prisma.startupStudioSession.delete({ where: { token } }).catch(() => undefined);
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
        await prisma.startupStudioSession.deleteMany({ where: { token } });
        return ok({ deleted: true });
      } catch (error) {
        console.error('deleteSessionByToken error', error);
        return fail('Failed to delete session');
      }
    },
  };
}
