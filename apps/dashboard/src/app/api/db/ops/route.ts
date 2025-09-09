import { NextRequest, NextResponse } from 'next/server';
import DatabaseService, { DatabaseOperation, SecurityContext } from '@repo/database/service';

// Demo user configuration
const DEMO_USER = {
  id: 'demo-user-123',
  tenantId: 'gentic',
  email: 'demo@gentic.com',
  name: 'Demo User',
  permissions: ['*:manage'], // Admin access for demo
  userRole: 'admin',
  companyId: 'gentic'
};

// Initialize database service
const dbService = new DatabaseService();

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    
    // Validate request structure
    if (!body.operation || !body.table) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields: operation and table'
      }, { status: 400 });
    }

    // Create security context (for now, always use demo user)
    const securityContext: SecurityContext = {
      userId: DEMO_USER.id,
      tenantId: DEMO_USER.tenantId,
      permissions: DEMO_USER.permissions,
      isAuthenticated: true,
      userRole: DEMO_USER.userRole,
      companyId: DEMO_USER.companyId
    };

    // Validate operation
    const operation: DatabaseOperation = {
      operation: body.operation,
      table: body.table,
      data: body.data,
      where: body.where,
      include: body.include,
      orderBy: body.orderBy,
      take: body.take,
      skip: body.skip
    };

    // Enhanced sanity checks
    const validationResult = await validateOperation(operation);
    if (!validationResult.valid) {
      return NextResponse.json({
        success: false,
        error: validationResult.error
      }, { status: 400 });
    }

    // Execute database operation
    const result = await dbService.executeOperation(operation, securityContext);

    if (result.success) {
      return NextResponse.json(result);
    } else {
      return NextResponse.json(result, { status: 400 });
    }

  } catch (error) {
    console.error('Database API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // For GET requests, we'll support listing records
    const table = searchParams.get('table');
    const operation = searchParams.get('operation') || 'list';
    
    if (!table) {
      return NextResponse.json({
        success: false,
        error: 'Missing required parameter: table'
      }, { status: 400 });
    }

    // Create security context
    const securityContext: SecurityContext = {
      userId: DEMO_USER.id,
      tenantId: DEMO_USER.tenantId,
      permissions: DEMO_USER.permissions,
      isAuthenticated: true,
      userRole: DEMO_USER.userRole,
      companyId: DEMO_USER.companyId
    };

    // Build operation object
    const operationObj: DatabaseOperation = {
      operation: operation as any,
      table,
      where: searchParams.get('where') ? JSON.parse(searchParams.get('where')!) : undefined,
      include: searchParams.get('include') ? JSON.parse(searchParams.get('include')!) : undefined,
      orderBy: searchParams.get('orderBy') ? JSON.parse(searchParams.get('orderBy')!) : undefined,
      take: searchParams.get('take') ? parseInt(searchParams.get('take')!) : undefined,
      skip: searchParams.get('skip') ? parseInt(searchParams.get('skip')!) : undefined
    };

    // Validate operation
    const validationResult = await validateOperation(operationObj);
    if (!validationResult.valid) {
      return NextResponse.json({
        success: false,
        error: validationResult.error
      }, { status: 400 });
    }

    // Execute operation
    const result = await dbService.executeOperation(operationObj, securityContext);

    if (result.success) {
      return NextResponse.json(result);
    } else {
      return NextResponse.json(result, { status: 400 });
    }

  } catch (error) {
    console.error('Database API GET error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}

/**
 * Enhanced validation for database operations
 */
async function validateOperation(operation: DatabaseOperation): Promise<{ valid: boolean; error?: string }> {
  // Check if table exists and is allowed
  const allowedTables = [
    'wa-agents',
    'wa-knowledge-sources', 
    'wa-conversations',
    'wa-workflows',
    'wa-analytics',
    'wa-roles',
    'wa-permissions',
    'wa-user-roles',
    'wa-companies',
    'wa-users'
  ];

  if (!allowedTables.includes(operation.table)) {
    return {
      valid: false,
      error: `Table '${operation.table}' is not allowed`
    };
  }

  // Validate operation-specific requirements
  switch (operation.operation) {
    case 'create':
      if (!operation.data || typeof operation.data !== 'object') {
        return {
          valid: false,
          error: 'Create operation requires data object'
        };
      }
      // Validate required fields for specific tables
      const createValidation = validateCreateData(operation.table, operation.data);
      if (!createValidation.valid) {
        return createValidation;
      }
      break;

    case 'read':
    case 'update':
    case 'delete':
      if (!operation.where || typeof operation.where !== 'object') {
        return {
          valid: false,
          error: `${operation.operation} operation requires where clause`
        };
      }
      // Validate where clause structure
      const whereValidation = validateWhereClause(operation.where);
      if (!whereValidation.valid) {
        return whereValidation;
      }
      break;

    case 'list':
      // Validate pagination parameters
      if (operation.take && (operation.take < 1 || operation.take > 1000)) {
        return {
          valid: false,
          error: 'Take parameter must be between 1 and 1000'
        };
      }
      if (operation.skip && operation.skip < 0) {
        return {
          valid: false,
          error: 'Skip parameter must be non-negative'
        };
      }
      break;

    default:
      return {
        valid: false,
        error: `Unsupported operation: ${operation.operation}`
      };
  }

  // Security checks - prevent setting system-managed fields
  if (operation.data) {
    const forbiddenFields = ['tenantId', 'createdBy', 'updatedBy', 'createdAt', 'updatedAt'];
    for (const field of forbiddenFields) {
      if (operation.data[field] !== undefined) {
        return {
          valid: false,
          error: `Cannot set '${field}' directly - it is managed by the system`
        };
      }
    }
  }

  return { valid: true };
}

/**
 * Validate create operation data
 */
function validateCreateData(table: string, data: any): { valid: boolean; error?: string } {
  // Table-specific validation rules
  const tableValidations: Record<string, (data: any) => { valid: boolean; error?: string }> = {
    'wa-agents': (data) => {
      if (!data.name || typeof data.name !== 'string') {
        return { valid: false, error: 'Agent name is required and must be a string' };
      }
      if (!data.type || typeof data.type !== 'string') {
        return { valid: false, error: 'Agent type is required and must be a string' };
      }
      return { valid: true };
    },
    'wa-knowledge-sources': (data) => {
      if (!data.name || typeof data.name !== 'string') {
        return { valid: false, error: 'Knowledge source name is required and must be a string' };
      }
      if (!data.type || typeof data.type !== 'string') {
        return { valid: false, error: 'Knowledge source type is required and must be a string' };
      }
      return { valid: true };
    },
    'wa-workflows': (data) => {
      if (!data.name || typeof data.name !== 'string') {
        return { valid: false, error: 'Workflow name is required and must be a string' };
      }
      if (!data.type || typeof data.type !== 'string') {
        return { valid: false, error: 'Workflow type is required and must be a string' };
      }
      return { valid: true };
    }
  };

  const validator = tableValidations[table];
  if (validator) {
    return validator(data);
  }

  return { valid: true };
}

/**
 * Validate where clause structure
 */
function validateWhereClause(where: any): { valid: boolean; error?: string } {
  // Prevent dangerous where clauses
  if (typeof where === 'object' && where !== null) {
    // Check for potential injection attempts
    const dangerousKeys = ['tenantId', 'createdBy', 'updatedBy'];
    for (const key of dangerousKeys) {
      if (where[key] !== undefined) {
        return {
          valid: false,
          error: `Cannot filter by '${key}' directly - it is managed by the system`
        };
      }
    }
  }

  return { valid: true };
} 