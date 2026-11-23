import { getPlatformConfig } from './config';
import { platformDbOperation } from './client';
import type {
  DatabaseResponse,
  DatabaseService,
  SecurityContext,
  StarterItemRecord,
  StarterSessionRecord,
  StarterUserRecord,
} from '@/lib/db/types';

function ok<T>(data: T): DatabaseResponse<T> {
  return { success: true, data };
}

function fail(error: string): DatabaseResponse<never> {
  return { success: false, error };
}

function asUser(data: unknown): StarterUserRecord {
  return data as StarterUserRecord;
}

function asSession(data: unknown): StarterSessionRecord {
  return data as StarterSessionRecord;
}

function asItem(data: unknown): StarterItemRecord {
  return data as StarterItemRecord;
}

function asItems(data: unknown): StarterItemRecord[] {
  return data as StarterItemRecord[];
}

function operationContext(
  context: Pick<SecurityContext, 'tenantId'> & Partial<Pick<SecurityContext, 'userId' | 'role'>>,
) {
  return {
    tenantId: context.tenantId,
    userId: context.userId || 'starter-api',
    role: context.role,
  };
}

export const platformDatabaseService: DatabaseService = {
  async createUser(context, input) {
    try {
      const data = await platformDbOperation<StarterUserRecord>(
        {
          operation: 'create',
          table: 'starter-users',
          data: {
            email: input.email,
            name: input.name,
            passwordHash: input.passwordHash,
            role: input.role || 'admin',
          },
        },
        operationContext(context),
      );
      return ok(asUser(data));
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to create user');
    }
  },

  async updateUserPasswordHash(context, email, passwordHash) {
    try {
      const data = await platformDbOperation<StarterUserRecord>(
        {
          operation: 'update',
          table: 'starter-users',
          where: { email },
          updateData: { passwordHash },
        },
        operationContext(context),
      );
      return ok(asUser(data));
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to update password hash');
    }
  },

  async findUserByEmail(context, email) {
    try {
      const data = await platformDbOperation<StarterUserRecord>(
        {
          operation: 'read',
          table: 'starter-users',
          where: { email },
        },
        operationContext(context),
      );
      return ok(asUser(data));
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'User not found');
    }
  },

  async findUserByUserId(context) {
    try {
      const data = await platformDbOperation<StarterUserRecord>(
        {
          operation: 'read',
          table: 'starter-users',
          where: { userId: context.userId },
        },
        operationContext(context),
      );
      return ok(asUser(data));
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'User not found');
    }
  },

  async createSession(context, input) {
    try {
      const data = await platformDbOperation<StarterSessionRecord>(
        {
          operation: 'create',
          table: 'starter-sessions',
          data: {
            userPk: input.userPk,
            token: input.token,
            expiresAt: input.expiresAt.toISOString(),
          },
        },
        operationContext(context),
      );
      return ok(asSession(data));
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to create session');
    }
  },

  async findSessionByToken(token) {
    try {
      const config = getPlatformConfig();
      const data = await platformDbOperation<StarterSessionRecord>(
        {
          operation: 'read',
          table: 'starter-sessions',
          where: { token },
        },
        { tenantId: config.tenantId, userId: 'session-lookup' },
      );
      return ok(asSession(data));
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Session not found');
    }
  },

  async deleteSessionByToken(token) {
    try {
      const config = getPlatformConfig();
      await platformDbOperation<{ ok: true }>(
        {
          operation: 'delete',
          table: 'starter-sessions',
          where: { token },
        },
        { tenantId: config.tenantId, userId: 'session-lookup' },
      );
      return ok({ ok: true });
    } catch {
      return ok({ ok: true });
    }
  },

  async listItems(context) {
    try {
      const data = await platformDbOperation<StarterItemRecord[]>(
        {
          operation: 'list',
          table: 'starter-items',
        },
        operationContext(context),
      );
      return ok(asItems(data));
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to list items');
    }
  },

  async createItem(context, input) {
    try {
      const data = await platformDbOperation<StarterItemRecord>(
        {
          operation: 'create',
          table: 'starter-items',
          data: {
            id: input.id,
            title: input.title,
            status: input.status,
          },
        },
        operationContext(context),
      );
      return ok(asItem(data));
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to create item');
    }
  },

  async updateItem(context, id, patch) {
    try {
      const data = await platformDbOperation<StarterItemRecord>(
        {
          operation: 'update',
          table: 'starter-items',
          where: { id },
          updateData: patch,
        },
        operationContext(context),
      );
      return ok(asItem(data));
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to update item');
    }
  },

  async deleteItem(context, id) {
    try {
      await platformDbOperation<{ ok: true }>(
        {
          operation: 'delete',
          table: 'starter-items',
          where: { id },
        },
        operationContext(context),
      );
      return ok({ ok: true });
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to delete item');
    }
  },
};
