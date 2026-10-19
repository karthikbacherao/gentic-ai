import DatabaseService, { type DatabaseOperation, type SecurityContext } from '@repo/database/service';
import {
  executeStarterPlatformDbOperation,
  isStarterShapedSchema,
  STARTER_ALLOWED_TABLES,
  validateStarterPlatformDbOperation,
} from './starter-db-ops';
import { getPlatformPrisma, isPlatformDatabaseConfigured } from './platform-prisma';

const publicDbService = new DatabaseService();
let platformPublicDbService: DatabaseService | null = null;

function getPublicPlatformDbService(): DatabaseService {
  if (!isPlatformDatabaseConfigured()) {
    return publicDbService;
  }
  if (!platformPublicDbService) {
    platformPublicDbService = new DatabaseService(getPlatformPrisma());
  }
  return platformPublicDbService;
}

const ALLOWED_TABLES = [
  'wa-agents',
  'wa-knowledge-sources',
  'wa-conversations',
  'wa-workflows',
  'wa-analytics',
  'wa-roles',
  'wa-permissions',
  'wa-user-roles',
  'wa-companies',
  'wa-users',
  'askb-websites',
  'askb-knowledge-sources',
  'askb-agents',
  'askb-settings',
  'askb-user-roles',
  'askb-discovered-urls',
] as const;

const PUBLIC_ALLOWED_TABLES = ALLOWED_TABLES;

export function listAllowedDbTables(schemaName = 'public'): readonly string[] {
  if (isStarterShapedSchema(schemaName)) {
    return STARTER_ALLOWED_TABLES;
  }
  return PUBLIC_ALLOWED_TABLES;
}

export function listStarterDbTables(): readonly string[] {
  return STARTER_ALLOWED_TABLES;
}

export async function executePlatformDbOperation(
  operation: DatabaseOperation,
  securityContext: SecurityContext,
  schemaName: string,
) {
  // Dedicated product schemas (gentic_starter, startup_finance_dashboard, …)
  // share the starter users/sessions/items table shape.
  if (isStarterShapedSchema(schemaName)) {
    return executeStarterPlatformDbOperation(operation, securityContext, schemaName);
  }

  if (schemaName !== 'public') {
    return {
      success: false as const,
      error: `DatabaseService operates on pg schema "public"; schema "${schemaName}" is not supported yet`,
    };
  }

  const validation = validatePlatformDbOperation(operation, schemaName);
  if (!validation.valid) {
    return { success: false as const, error: validation.error || 'Invalid operation' };
  }
  return getPublicPlatformDbService().executeOperation(operation, securityContext);
}

export function validatePlatformDbOperation(
  operation: DatabaseOperation,
  schemaName = 'public',
): { valid: boolean; error?: string } {
  if (isStarterShapedSchema(schemaName)) {
    return validateStarterPlatformDbOperation(operation);
  }

  if (!PUBLIC_ALLOWED_TABLES.includes(operation.table as (typeof PUBLIC_ALLOWED_TABLES)[number])) {
    return { valid: false, error: `Table '${operation.table}' is not allowed` };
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
      if (operation.take && (operation.take < 1 || operation.take > 1000)) {
        return { valid: false, error: 'Take parameter must be between 1 and 1000' };
      }
      if (operation.skip && operation.skip < 0) {
        return { valid: false, error: 'Skip parameter must be non-negative' };
      }
      break;
    case 'upsert':
      if (!operation.where || typeof operation.where !== 'object') {
        return { valid: false, error: 'Upsert operation requires where clause' };
      }
      if (!operation.data || typeof operation.data !== 'object') {
        return { valid: false, error: 'Upsert operation requires data object' };
      }
      break;
    default:
      return { valid: false, error: `Unsupported operation: ${operation.operation}` };
  }

  if (operation.data) {
    const forbiddenFields = ['tenantId', 'createdBy', 'updatedBy', 'createdAt', 'updatedAt'];
    for (const field of forbiddenFields) {
      if (operation.data[field] !== undefined) {
        return { valid: false, error: `Cannot set '${field}' directly - it is managed by the system` };
      }
    }
  }

  if (operation.where && typeof operation.where === 'object') {
    const dangerousKeys = ['tenantId', 'createdBy', 'updatedBy'];
    for (const key of dangerousKeys) {
      if (operation.where[key] !== undefined) {
        return { valid: false, error: `Cannot filter by '${key}' directly - it is managed by the system` };
      }
    }
  }

  return { valid: true };
}
