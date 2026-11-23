import { PrismaClient } from '@/generated/prisma';
import { getDbConfig } from './config';
import type {
  DatabaseResponse,
  DatabaseService,
  StarterItemRecord,
  StarterSessionRecord,
  StarterUserRecord,
} from './types';

let prisma: PrismaClient | undefined;

function getPrisma(): PrismaClient {
  if (!prisma) {
    const config = getDbConfig();
    if (!config.databaseUrl) {
      throw new Error('DATABASE_URL is not configured');
    }
    prisma = new PrismaClient({
      datasources: { db: { url: config.databaseUrl } },
    });
  }
  return prisma;
}

function ok<T>(data: T): DatabaseResponse<T> {
  return { success: true, data };
}

function fail(error: string): DatabaseResponse<never> {
  return { success: false, error };
}

function toUser(row: {
  id: string;
  tenantId: string;
  userId: string;
  email: string;
  name: string;
  passwordHash: string;
  role: string;
  createdAt: Date;
  updatedAt: Date;
}): StarterUserRecord {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toSession(row: {
  id: string;
  tenantId: string;
  userId: string;
  userPk: string;
  token: string;
  expiresAt: Date;
  createdAt: Date;
}): StarterSessionRecord {
  return {
    ...row,
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

function toItem(row: {
  id: string;
  tenantId: string;
  userId: string;
  title: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}): StarterItemRecord {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const prismaDatabaseService: DatabaseService = {
  async createUser(context, input) {
    try {
      const row = await getPrisma().starterUser.create({
        data: {
          tenantId: context.tenantId,
          userId: context.userId,
          email: input.email,
          name: input.name,
          passwordHash: input.passwordHash,
          role: input.role || 'admin',
        },
      });
      return ok(toUser(row));
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to create user');
    }
  },

  async updateUserPasswordHash(context, email, passwordHash) {
    try {
      const row = await getPrisma().starterUser.update({
        where: { tenantId_email: { tenantId: context.tenantId, email } },
        data: { passwordHash },
      });
      return ok(toUser(row));
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to update password hash');
    }
  },

  async findUserByEmail(context, email) {
    const row = await getPrisma().starterUser.findUnique({
      where: { tenantId_email: { tenantId: context.tenantId, email } },
    });
    return row ? ok(toUser(row)) : fail('User not found');
  },

  async findUserByUserId(context) {
    const row = await getPrisma().starterUser.findUnique({
      where: { tenantId_userId: { tenantId: context.tenantId, userId: context.userId } },
    });
    return row ? ok(toUser(row)) : fail('User not found');
  },

  async createSession(context, input) {
    const row = await getPrisma().starterSession.create({
      data: {
        tenantId: context.tenantId,
        userId: context.userId,
        userPk: input.userPk,
        token: input.token,
        expiresAt: input.expiresAt,
      },
    });
    return ok(toSession(row));
  },

  async findSessionByToken(token) {
    const row = await getPrisma().starterSession.findUnique({ where: { token } });
    if (!row) return fail('Session not found');
    if (row.expiresAt.getTime() < Date.now()) return fail('Session expired');
    return ok(toSession(row));
  },

  async deleteSessionByToken(token) {
    try {
      await getPrisma().starterSession.delete({ where: { token } });
    } catch {
      // already gone
    }
    return ok({ ok: true });
  },

  async listItems(context) {
    const rows = await getPrisma().starterItem.findMany({
      where: { tenantId: context.tenantId },
      orderBy: { createdAt: 'desc' },
    });
    return ok(rows.map(toItem));
  },

  async createItem(context, input) {
    const row = await getPrisma().starterItem.create({
      data: {
        id: input.id,
        tenantId: context.tenantId,
        userId: context.userId,
        title: input.title,
        status: input.status,
      },
    });
    return ok(toItem(row));
  },

  async updateItem(context, id, patch) {
    const existing = await getPrisma().starterItem.findFirst({
      where: { id, tenantId: context.tenantId },
    });
    if (!existing) return fail('Item not found');
    const row = await getPrisma().starterItem.update({
      where: { id },
      data: {
        title: patch.title,
        status: patch.status,
      },
    });
    return ok(toItem(row));
  },

  async deleteItem(context, id) {
    const existing = await getPrisma().starterItem.findFirst({
      where: { id, tenantId: context.tenantId },
    });
    if (!existing) return fail('Item not found');
    await getPrisma().starterItem.delete({ where: { id } });
    return ok({ ok: true });
  },
};
