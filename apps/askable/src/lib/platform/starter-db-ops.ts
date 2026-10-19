import { Prisma } from '@repo/database/client';
import type { DatabaseOperation, SecurityContext } from '@repo/database/service';
import { createPlatformDirectPrisma, getPlatformPrisma } from './platform-prisma';

/**
 * Logical table names accepted from starter-shaped product apps.
 * Physical tables live in each app's dedicated Postgres schema
 * (e.g. gentic_starter, startup_finance_dashboard).
 */
const STARTER_TABLES: Record<string, 'users' | 'sessions' | 'items'> = {
  'starter-users': 'users',
  users: 'users',
  'crm-users': 'users',
  'starter-sessions': 'sessions',
  sessions: 'sessions',
  'crm-sessions': 'sessions',
  'starter-items': 'items',
  items: 'items',
  'crm-items': 'items',
};

export type StarterDbTable = keyof typeof STARTER_TABLES;

/** Canonical logical names (preferred by gentic-starter clients). */
export const STARTER_ALLOWED_TABLES = [
  'starter-users',
  'starter-sessions',
  'starter-items',
] as const;

const SAFE_SCHEMA = /^[a-z][a-z0-9_]{0,62}$/;

function physicalTable(logical: string): 'users' | 'sessions' | 'items' | null {
  return STARTER_TABLES[logical] ?? null;
}

/** Quote a validated product schema + physical table for raw SQL. */
function qualifiedTable(schemaName: string, physical: string): Prisma.Sql {
  if (!SAFE_SCHEMA.test(schemaName) || !SAFE_SCHEMA.test(physical)) {
    throw new Error('Invalid schema or table identifier');
  }
  return Prisma.raw(`"${schemaName}"."${physical}"`);
}

function newId(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 25);
}

function serializeRow(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if (value instanceof Date) {
      out[key] = value.toISOString();
    } else {
      out[key] = value;
    }
  }
  return out;
}

function serializeRows(rows: Record<string, unknown>[]): Record<string, unknown>[] {
  return rows.map((row) => serializeRow(row));
}

export function isStarterShapedSchema(schemaName: string): boolean {
  const normalized = schemaName.trim().toLowerCase();
  if (normalized === 'public') return false;
  return SAFE_SCHEMA.test(normalized);
}

export function validateStarterPlatformDbOperation(
  operation: DatabaseOperation,
): { valid: boolean; error?: string } {
  if (!physicalTable(operation.table)) {
    return {
      valid: false,
      error: `Table '${operation.table}' is not allowed for starter-shaped schemas (use starter-users|users|crm-users, starter-sessions|sessions|crm-sessions, starter-items|items|crm-items)`,
    };
  }

  switch (operation.operation) {
    case 'create':
      if (!operation.data || typeof operation.data !== 'object') {
        return { valid: false, error: 'Create operation requires data object' };
      }
      break;
    case 'read':
    case 'update':
    case 'delete':
      if (!operation.where || typeof operation.where !== 'object') {
        return { valid: false, error: `${operation.operation} operation requires where clause` };
      }
      break;
    case 'list':
      break;
    default:
      return { valid: false, error: `Unsupported operation: ${operation.operation}` };
  }

  return { valid: true };
}

export async function executeStarterPlatformDbOperation(
  operation: DatabaseOperation,
  securityContext: SecurityContext,
  schemaName: string,
) {
  const schema = schemaName.trim().toLowerCase();
  if (!isStarterShapedSchema(schema)) {
    return {
      success: false as const,
      error: `Starter database adapter cannot use pg schema "${schemaName}"`,
    };
  }

  const validation = validateStarterPlatformDbOperation(operation);
  if (!validation.valid) {
    return { success: false as const, error: validation.error || 'Invalid operation' };
  }

  const physical = physicalTable(operation.table);
  if (!physical) {
    return { success: false as const, error: `Unknown starter table "${operation.table}"` };
  }

  const tenantId = securityContext.tenantId;

  try {
    switch (operation.operation) {
      case 'create':
        return await createStarterRecord(schema, physical, tenantId, securityContext.userId, operation);
      case 'read':
        return await readStarterRecord(schema, physical, tenantId, operation);
      case 'update':
        return await updateStarterRecord(schema, physical, tenantId, operation);
      case 'delete':
        return await deleteStarterRecord(schema, physical, tenantId, operation);
      case 'list':
        return await listStarterRecords(schema, physical, tenantId, operation);
      default:
        return { success: false as const, error: `Unsupported operation: ${operation.operation}` };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Starter database operation failed';
    return { success: false as const, error: message };
  }
}

async function createStarterRecord(
  schema: string,
  physical: string,
  tenantId: string,
  userId: string,
  operation: DatabaseOperation,
) {
  const data = operation.data as Record<string, unknown>;
  const id = typeof data.id === 'string' && data.id.length > 0 ? data.id : newId();
  const now = new Date();
  const table = qualifiedTable(schema, physical);

  if (physical === 'users') {
    const rows = await getPlatformPrisma().$queryRaw<Record<string, unknown>[]>`
      INSERT INTO ${table} (
        id, "tenantId", "userId", email, name, "passwordHash", role, "createdAt", "updatedAt"
      ) VALUES (
        ${id},
        ${tenantId},
        ${userId},
        ${String(data.email)},
        ${String(data.name)},
        ${String(data.passwordHash)},
        ${typeof data.role === 'string' ? data.role : 'admin'},
        ${now},
        ${now}
      )
      RETURNING *
    `;
    return { success: true as const, data: serializeRow(rows[0]) };
  }

  if (physical === 'sessions') {
    const expiresAt =
      data.expiresAt instanceof Date ? data.expiresAt : new Date(String(data.expiresAt));
    const rows = await getPlatformPrisma().$queryRaw<Record<string, unknown>[]>`
      INSERT INTO ${table} (
        id, "tenantId", "userId", "userPk", token, "expiresAt", "createdAt"
      ) VALUES (
        ${id},
        ${tenantId},
        ${userId},
        ${String(data.userPk)},
        ${String(data.token)},
        ${expiresAt},
        ${now}
      )
      RETURNING *
    `;
    return { success: true as const, data: serializeRow(rows[0]) };
  }

  if (physical === 'items') {
    const rows = await getPlatformPrisma().$queryRaw<Record<string, unknown>[]>`
      INSERT INTO ${table} (
        id, "tenantId", "userId", title, status, "createdAt", "updatedAt"
      ) VALUES (
        ${id},
        ${tenantId},
        ${userId},
        ${String(data.title)},
        ${typeof data.status === 'string' ? data.status : 'open'},
        ${now},
        ${now}
      )
      RETURNING *
    `;
    return { success: true as const, data: serializeRow(rows[0]) };
  }

  return { success: false as const, error: `Create not supported for ${physical}` };
}

async function readStarterRecord(
  schema: string,
  physical: string,
  tenantId: string,
  operation: DatabaseOperation,
) {
  const where = operation.where as Record<string, unknown>;
  const table = qualifiedTable(schema, physical);

  if (physical === 'users') {
    if (typeof where.email === 'string') {
      const rows = await getPlatformPrisma().$queryRaw<Record<string, unknown>[]>`
        SELECT * FROM ${table}
        WHERE "tenantId" = ${tenantId} AND email = ${where.email}
        LIMIT 1
      `;
      return rows[0]
        ? { success: true as const, data: serializeRow(rows[0]) }
        : { success: false as const, error: 'User not found' };
    }
    if (typeof where.userId === 'string') {
      const rows = await getPlatformPrisma().$queryRaw<Record<string, unknown>[]>`
        SELECT * FROM ${table}
        WHERE "tenantId" = ${tenantId} AND "userId" = ${where.userId}
        LIMIT 1
      `;
      return rows[0]
        ? { success: true as const, data: serializeRow(rows[0]) }
        : { success: false as const, error: 'User not found' };
    }
  }

  if (physical === 'sessions' && typeof where.token === 'string') {
    const rows = await getPlatformPrisma().$queryRaw<Record<string, unknown>[]>`
      SELECT * FROM ${table}
      WHERE token = ${where.token}
      LIMIT 1
    `;
    const row = rows[0];
    if (!row) return { success: false as const, error: 'Session not found' };
    const expiresAt = row.expiresAt instanceof Date ? row.expiresAt : new Date(String(row.expiresAt));
    if (expiresAt.getTime() < Date.now()) {
      return { success: false as const, error: 'Session expired' };
    }
    return { success: true as const, data: serializeRow(row) };
  }

  if (physical === 'items' && typeof where.id === 'string') {
    const rows = await getPlatformPrisma().$queryRaw<Record<string, unknown>[]>`
      SELECT * FROM ${table}
      WHERE "tenantId" = ${tenantId} AND id = ${where.id}
      LIMIT 1
    `;
    return rows[0]
      ? { success: true as const, data: serializeRow(rows[0]) }
      : { success: false as const, error: 'Item not found' };
  }

  return { success: false as const, error: 'Unsupported read filter' };
}

async function updateStarterRecord(
  schema: string,
  physical: string,
  tenantId: string,
  operation: DatabaseOperation,
) {
  const where = operation.where as Record<string, unknown>;
  const patch = (operation.updateData || operation.data) as Record<string, unknown> | undefined;
  if (!patch || typeof patch !== 'object') {
    return { success: false as const, error: 'Update operation requires updateData' };
  }

  if (physical !== 'items' && physical !== 'users') {
    return { success: false as const, error: 'Unsupported update filter' };
  }

  const table = qualifiedTable(schema, physical);

  if (physical === 'users') {
    if (typeof where.email !== 'string') {
      return { success: false as const, error: 'User update requires where.email' };
    }
    const existing = await getPlatformPrisma().$queryRaw<Record<string, unknown>[]>`
      SELECT id FROM ${table}
      WHERE "tenantId" = ${tenantId} AND email = ${where.email}
      LIMIT 1
    `;
    if (!existing[0]) return { success: false as const, error: 'User not found' };

    const passwordHash = typeof patch.passwordHash === 'string' ? patch.passwordHash : undefined;
    const name = typeof patch.name === 'string' ? patch.name : undefined;
    const role = typeof patch.role === 'string' ? patch.role : undefined;
    const now = new Date();
    const rows = await getPlatformPrisma().$queryRaw<Record<string, unknown>[]>`
      UPDATE ${table}
      SET
        "passwordHash" = COALESCE(${passwordHash ?? null}, "passwordHash"),
        name = COALESCE(${name ?? null}, name),
        role = COALESCE(${role ?? null}, role),
        "updatedAt" = ${now}
      WHERE "tenantId" = ${tenantId} AND email = ${where.email}
      RETURNING *
    `;
    return { success: true as const, data: serializeRow(rows[0]) };
  }

  if (typeof where.id !== 'string') {
    return { success: false as const, error: 'Unsupported update filter' };
  }

  const existing = await getPlatformPrisma().$queryRaw<Record<string, unknown>[]>`
    SELECT id FROM ${table}
    WHERE "tenantId" = ${tenantId} AND id = ${where.id}
    LIMIT 1
  `;
  if (!existing[0]) return { success: false as const, error: 'Item not found' };

  const title = typeof patch.title === 'string' ? patch.title : undefined;
  const status = typeof patch.status === 'string' ? patch.status : undefined;
  const now = new Date();

  const rows = await getPlatformPrisma().$queryRaw<Record<string, unknown>[]>`
    UPDATE ${table}
    SET
      title = COALESCE(${title ?? null}, title),
      status = COALESCE(${status ?? null}, status),
      "updatedAt" = ${now}
    WHERE id = ${where.id}
    RETURNING *
  `;
  return { success: true as const, data: serializeRow(rows[0]) };
}

async function deleteStarterRecord(
  schema: string,
  physical: string,
  tenantId: string,
  operation: DatabaseOperation,
) {
  const where = operation.where as Record<string, unknown>;
  const table = qualifiedTable(schema, physical);

  if (physical === 'sessions' && typeof where.token === 'string') {
    await getPlatformPrisma().$executeRaw`
      DELETE FROM ${table} WHERE token = ${where.token}
    `;
    return { success: true as const, data: { ok: true } };
  }

  if (physical === 'items' && typeof where.id === 'string') {
    const existing = await getPlatformPrisma().$queryRaw<Record<string, unknown>[]>`
      SELECT id FROM ${table}
      WHERE "tenantId" = ${tenantId} AND id = ${where.id}
      LIMIT 1
    `;
    if (!existing[0]) return { success: false as const, error: 'Item not found' };
    await getPlatformPrisma().$executeRaw`
      DELETE FROM ${table} WHERE id = ${where.id}
    `;
    return { success: true as const, data: { ok: true } };
  }

  return { success: false as const, error: 'Unsupported delete filter' };
}

async function listStarterRecords(
  schema: string,
  physical: string,
  tenantId: string,
  _operation: DatabaseOperation,
) {
  if (physical !== 'items') {
    return { success: false as const, error: 'List not supported for this table' };
  }

  const table = qualifiedTable(schema, physical);
  const rows = await getPlatformPrisma().$queryRaw<Record<string, unknown>[]>`
    SELECT * FROM ${table}
    WHERE "tenantId" = ${tenantId}
    ORDER BY "createdAt" DESC
  `;
  return { success: true as const, data: serializeRows(rows) };
}

/**
 * Create starter-shaped auth tables (users/sessions/items) in a product schema
 * if missing. Used when Studio migrates a different Postgres than Askable hosts.
 */
export async function bootstrapStarterShapedSchema(schemaName: string) {
  const schema = schemaName.trim().toLowerCase();
  if (!isStarterShapedSchema(schema)) {
    return { success: false as const, error: `Cannot bootstrap schema "${schemaName}"` };
  }
  if (!SAFE_SCHEMA.test(schema)) {
    return { success: false as const, error: 'Invalid schema identifier' };
  }

  const prisma = createPlatformDirectPrisma();
  const schemaIdent = Prisma.raw(`"${schema}"`);
  try {
    await prisma.$executeRaw`CREATE SCHEMA IF NOT EXISTS ${schemaIdent}`;
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS ${Prisma.raw(`"${schema}"."users"`)} (
        id TEXT PRIMARY KEY,
        "tenantId" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        email TEXT NOT NULL,
        name TEXT NOT NULL,
        "passwordHash" TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'admin',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL
      )
    `;
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS ${Prisma.raw(`"${schema}"."sessions"`)} (
        id TEXT PRIMARY KEY,
        "tenantId" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "userPk" TEXT NOT NULL,
        token TEXT NOT NULL,
        "expiresAt" TIMESTAMP(3) NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `;
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS ${Prisma.raw(`"${schema}"."items"`)} (
        id TEXT PRIMARY KEY,
        "tenantId" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        title TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL
      )
    `;
    await prisma.$executeRaw`
      CREATE UNIQUE INDEX IF NOT EXISTS ${Prisma.raw(`"${schema}_users_tenant_email_key"`)}
      ON ${Prisma.raw(`"${schema}"."users"`)} ("tenantId", email)
    `;
    await prisma.$executeRaw`
      CREATE UNIQUE INDEX IF NOT EXISTS ${Prisma.raw(`"${schema}_users_tenant_userid_key"`)}
      ON ${Prisma.raw(`"${schema}"."users"`)} ("tenantId", "userId")
    `;
    await prisma.$executeRaw`
      CREATE INDEX IF NOT EXISTS ${Prisma.raw(`"${schema}_users_tenant_idx"`)}
      ON ${Prisma.raw(`"${schema}"."users"`)} ("tenantId")
    `;
    await prisma.$executeRaw`
      CREATE UNIQUE INDEX IF NOT EXISTS ${Prisma.raw(`"${schema}_sessions_token_key"`)}
      ON ${Prisma.raw(`"${schema}"."sessions"`)} (token)
    `;
    await prisma.$executeRaw`
      CREATE INDEX IF NOT EXISTS ${Prisma.raw(`"${schema}_sessions_tenant_user_idx"`)}
      ON ${Prisma.raw(`"${schema}"."sessions"`)} ("tenantId", "userId")
    `;
    await prisma.$executeRaw`
      CREATE INDEX IF NOT EXISTS ${Prisma.raw(`"${schema}_items_tenant_idx"`)}
      ON ${Prisma.raw(`"${schema}"."items"`)} ("tenantId")
    `;
    await prisma.$executeRaw`
      CREATE INDEX IF NOT EXISTS ${Prisma.raw(`"${schema}_items_tenant_user_idx"`)}
      ON ${Prisma.raw(`"${schema}"."items"`)} ("tenantId", "userId")
    `;

    return {
      success: true as const,
      schemaName: schema,
      tables: ['users', 'sessions', 'items'] as const,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Bootstrap failed';
    return { success: false as const, error: message };
  } finally {
    await prisma.$disconnect().catch(() => undefined);
  }
}
