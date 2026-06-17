import { NextRequest, NextResponse } from 'next/server';
import DatabaseService, { DatabaseOperation, SecurityContext } from '@repo/database/service';
import { createClient } from '@supabase/supabase-js';
import prisma from '@repo/database';
import { isProdOperatorHost } from '@/lib/gentic/prod-operator-host';

/** Dev-only legacy WA* API. Disabled on operator production host (Sprint 10); archived Sprint 15. */
const LEGACY_DB_OPS_DISABLED = {
  success: false,
  error:
    'Legacy WA* database API is disabled on the operator console. Use /api/gentic/admin/* instead.',
} as const;

function legacyDbOpsDisabledResponse(request: NextRequest): NextResponse | null {
  const host = request.headers.get('host') ?? '';
  if (!isProdOperatorHost(host)) return null;
  return NextResponse.json(LEGACY_DB_OPS_DISABLED, { status: 410 });
}

function withLegacyDeprecationHeader(response: NextResponse): NextResponse {
  response.headers.set(
    'Deprecation',
    'true',
  );
  response.headers.set(
    'Link',
    '</api/gentic/admin>; rel="successor-version"',
  );
  return response;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// Helper function to get user from request
async function getUserFromRequest(request: NextRequest): Promise<SecurityContext | null> {
  try {
    // Try to get auth token from Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      console.log('No valid authorization header found');
      return null;
    }

    const token = authHeader.substring(7);
    console.log('Token received:', token.substring(0, 20) + '...');
    
    // For now, let's use a simpler approach - check if we have a valid session
    // by calling our session endpoint
    try {
      const sessionResponse = await fetch(`${request.nextUrl.origin}/api/auth/session`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!sessionResponse.ok) {
        console.log('Session validation failed:', sessionResponse.status);
        return null;
      }

      const sessionData = await sessionResponse.json();
      if (!sessionData.success || !sessionData.user) {
        console.log('Session data invalid:', sessionData);
        return null;
      }

      const user = sessionData.user;
      console.log('User found:', user.email, 'tenantId:', user.tenantId);

      return {
        userId: user.id,
        tenantId: user.tenantId,
        permissions: ['*:manage'], // Admin access for now
        isAuthenticated: true,
        userRole: user.role,
        companyId: user.tenantId
      };
    } catch (sessionError) {
      console.error('Session validation error:', sessionError);
      return null;
    }
  } catch (error) {
    console.error('Error getting user from request:', error);
    return null;
  }
}


// Initialize database service
const dbService = new DatabaseService();

export async function POST(request: NextRequest) {
  const disabled = legacyDbOpsDisabledResponse(request);
  if (disabled) return disabled;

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

    // Get user from request
    const securityContext = await getUserFromRequest(request);
    if (!securityContext) {
      return NextResponse.json({
        success: false,
        error: 'Authentication required'
      }, { status: 401 });
    }

    // Validate operation
    const operation: DatabaseOperation = {
      operation: body.operation,
      table: body.table,
      data: body.data,
      where: body.where,
      updateData: body.updateData,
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
      return withLegacyDeprecationHeader(NextResponse.json(result));
    } else {
      return withLegacyDeprecationHeader(NextResponse.json(result, { status: 400 }));
    }

  } catch (error) {
    console.error('Database API error:', error);
    return withLegacyDeprecationHeader(NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 }));
  }
}

export async function GET(request: NextRequest) {
  const disabled = legacyDbOpsDisabledResponse(request);
  if (disabled) return disabled;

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

    // Get user from request
    const securityContext = await getUserFromRequest(request);
    if (!securityContext) {
      return NextResponse.json({
        success: false,
        error: 'Authentication required'
      }, { status: 401 });
    }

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
      return withLegacyDeprecationHeader(NextResponse.json(result));
    } else {
      return withLegacyDeprecationHeader(NextResponse.json(result, { status: 400 }));
    }

  } catch (error) {
    console.error('Database API GET error:', error);
    return withLegacyDeprecationHeader(NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 }));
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
    'wa-users',
    // Askable tables
    'askb-websites',
    'askb-knowledge-sources',
    'askb-agents',
    'askb-settings',
    'askb-user-roles',
    'askb-discovered-urls'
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

    case 'upsert':
      if (!operation.where || typeof operation.where !== 'object') {
        return {
          valid: false,
          error: 'Upsert operation requires where clause'
        };
      }
      if (!operation.data || typeof operation.data !== 'object') {
        return {
          valid: false,
          error: 'Upsert operation requires data object'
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
    },
    'askb-websites': (data) => {
      if (!data.url || typeof data.url !== 'string') {
        return { valid: false, error: 'Website url is required and must be a string' };
      }
      return { valid: true };
    },
    'askb-knowledge-sources': (data) => {
      if (!data.name || typeof data.name !== 'string') {
        return { valid: false, error: 'Knowledge source name is required and must be a string' };
      }
      if (!data.type || typeof data.type !== 'string') {
        return { valid: false, error: 'Knowledge source type is required and must be a string' };
      }
      return { valid: true };
    },
    'askb-agents': (data) => {
      if (!data.name || typeof data.name !== 'string') {
        return { valid: false, error: 'Agent name is required and must be a string' };
      }
      if (!data.type || typeof data.type !== 'string') {
        return { valid: false, error: 'Agent type is required and must be a string' };
      }
      return { valid: true };
    },
    'askb-settings': (data) => {
      if (!data.key || typeof data.key !== 'string') {
        return { valid: false, error: 'Settings key is required and must be a string' };
      }
      if (typeof data.value !== 'string') {
        return { valid: false, error: 'Settings value must be a stringified JSON' };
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