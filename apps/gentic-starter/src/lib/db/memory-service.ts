import type {
  DatabaseResponse,
  DatabaseService,
  StarterItemRecord,
  StarterSessionRecord,
  StarterUserRecord,
} from './types';

type MemoryTables = {
  users: StarterUserRecord[];
  sessions: StarterSessionRecord[];
  items: StarterItemRecord[];
};

const globalStore = globalThis as typeof globalThis & { __genticStarterMemory?: MemoryTables };

function tables(): MemoryTables {
  if (!globalStore.__genticStarterMemory) {
    globalStore.__genticStarterMemory = { users: [], sessions: [], items: [] };
  }
  return globalStore.__genticStarterMemory;
}

function nowIso(): string {
  return new Date().toISOString();
}

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

function ok<T>(data: T): DatabaseResponse<T> {
  return { success: true, data };
}

function fail(error: string): DatabaseResponse<never> {
  return { success: false, error };
}

export function resetMemoryDatabaseForTests(): void {
  const store = tables();
  store.users.length = 0;
  store.sessions.length = 0;
  store.items.length = 0;
}

export const memoryDatabaseService: DatabaseService = {
  async createUser(context, input) {
    const { users } = tables();
    if (users.some((row) => row.tenantId === context.tenantId && row.email === input.email)) {
      return fail('User already exists for this tenant');
    }
    const timestamp = nowIso();
    const row: StarterUserRecord = {
      id: newId('usr'),
      tenantId: context.tenantId,
      userId: context.userId,
      email: input.email,
      name: input.name,
      passwordHash: input.passwordHash,
      role: input.role || 'admin',
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    users.push(row);
    return ok(row);
  },

  async updateUserPasswordHash(context, email, passwordHash) {
    const { users } = tables();
    const row = users.find((item) => item.tenantId === context.tenantId && item.email === email);
    if (!row) return fail('User not found');
    row.passwordHash = passwordHash;
    row.updatedAt = nowIso();
    return ok(row);
  },

  async findUserByEmail(context, email) {
    const { users } = tables();
    const row = users.find((item) => item.tenantId === context.tenantId && item.email === email);
    return row ? ok(row) : fail('User not found');
  },

  async findUserByUserId(context) {
    const { users } = tables();
    const row = users.find((item) => item.tenantId === context.tenantId && item.userId === context.userId);
    return row ? ok(row) : fail('User not found');
  },

  async createSession(context, input) {
    const { sessions } = tables();
    const row: StarterSessionRecord = {
      id: newId('ses'),
      tenantId: context.tenantId,
      userId: context.userId,
      userPk: input.userPk,
      token: input.token,
      expiresAt: input.expiresAt.toISOString(),
      createdAt: nowIso(),
    };
    sessions.push(row);
    return ok(row);
  },

  async findSessionByToken(token) {
    const { sessions } = tables();
    const row = sessions.find((item) => item.token === token);
    if (!row) return fail('Session not found');
    if (new Date(row.expiresAt).getTime() < Date.now()) return fail('Session expired');
    return ok(row);
  },

  async deleteSessionByToken(token) {
    const { sessions } = tables();
    const index = sessions.findIndex((item) => item.token === token);
    if (index >= 0) sessions.splice(index, 1);
    return ok({ ok: true });
  },

  async listItems(context) {
    const { items } = tables();
    const rows = items
      .filter((item) => item.tenantId === context.tenantId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return ok(rows);
  },

  async createItem(context, input) {
    const { items } = tables();
    const timestamp = nowIso();
    const row: StarterItemRecord = {
      id: input.id,
      tenantId: context.tenantId,
      userId: context.userId,
      title: input.title,
      status: input.status,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    items.push(row);
    return ok(row);
  },

  async updateItem(context, id, patch) {
    const { items } = tables();
    const row = items.find((item) => item.id === id && item.tenantId === context.tenantId);
    if (!row) return fail('Item not found');
    if (patch.title !== undefined) row.title = patch.title;
    if (patch.status !== undefined) row.status = patch.status;
    row.updatedAt = nowIso();
    return ok(row);
  },

  async deleteItem(context, id) {
    const { items } = tables();
    const index = items.findIndex((item) => item.id === id && item.tenantId === context.tenantId);
    if (index < 0) return fail('Item not found');
    items.splice(index, 1);
    return ok({ ok: true });
  },
};
