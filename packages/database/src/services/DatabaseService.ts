import { PrismaClient } from '@prisma/client';
import prisma from '../../prisma/prisma';

export interface DatabaseOperation {
  operation: 'create' | 'read' | 'update' | 'delete' | 'list';
  table: string;
  data?: any;
  where?: any;
  include?: any;
  orderBy?: any;
  take?: number;
  skip?: number;
}

export interface DatabaseResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  metadata?: {
    totalCount?: number;
    page?: number;
    pageSize?: number;
    hasMore?: boolean;
  };
}

export interface SecurityContext {
  userId: string;
  tenantId: string;
  permissions: string[];
  isAuthenticated?: boolean;
  userRole?: string;
  companyId?: string;
}

export interface AuditTrail {
  createdBy: string;
  createdAt: Date;
  updatedBy: string;
  updatedAt: Date;
  tenantId: string;
}

export class DatabaseService {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = prisma;
  }

  /**
   * Map API table names to Prisma model names
   */
  private getPrismaModelName(tableName: string): string {
    const tableMapping: Record<string, string> = {
      'wa-agents': 'WAAgent',
      'wa-knowledge-sources': 'WAKnowledgeSource',
      'wa-conversations': 'WAConversation',
      'wa-workflows': 'WAWorkflow',
      'wa-analytics': 'WAAnalytics',
      'wa-roles': 'WARole',
      'wa-permissions': 'WAPermission',
      'wa-user-roles': 'WAUserRole',
      'wa-companies': 'WACompany',
      'wa-users': 'WAUser'
    };

    return tableMapping[tableName] || tableName;
  }

  /**
   * Generic method to execute database operations
   */
  async executeOperation<T = any>(
    operation: DatabaseOperation,
    securityContext: SecurityContext
  ): Promise<DatabaseResponse<T>> {
    try {
      // Validate operation
      if (!this.isValidOperation(operation)) {
        return {
          success: false,
          error: 'Invalid operation format'
        };
      }

      // Security validation
      const permissionCheck = await this.hasPermission(operation, securityContext);
      if (!permissionCheck.allowed) {
        return {
          success: false,
          error: `Insufficient permissions: ${permissionCheck.reason}`
        };
      }

      // Execute operation based on type
      switch (operation.operation) {
        case 'create':
          return await this.createRecord(operation, securityContext) as DatabaseResponse<T>;
        case 'read':
          return await this.readRecord(operation, securityContext) as DatabaseResponse<T>;
        case 'update':
          return await this.updateRecord(operation, securityContext) as DatabaseResponse<T>;
        case 'delete':
          return await this.deleteRecord(operation, securityContext) as DatabaseResponse<T>;
        case 'list':
          return await this.listRecords(operation, securityContext) as DatabaseResponse<T>;
        default:
          return {
            success: false,
            error: 'Unsupported operation'
          };
      }
    } catch (error) {
      console.error('Database operation error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  /**
   * Create a new record
   */
  private async createRecord<T = any>(
    operation: DatabaseOperation,
    securityContext: SecurityContext
  ): Promise<DatabaseResponse<T>> {
    try {
      // Add security context and audit trail to data
      // Only add fields that exist in the Prisma schema
      const dataWithContext = {
        ...operation.data,
        tenantId: securityContext.tenantId,
        userId: securityContext.userId,
        // createdAt and updatedAt are handled by Prisma @default(now()) and @updatedAt
      };

      // Get the correct Prisma model name
      const modelName = this.getPrismaModelName(operation.table);

      // Execute create operation
      const result = await (this.prisma as any)[modelName].create({
        data: dataWithContext
      });

      return {
        success: true,
        data: result,
        message: 'Record created successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to create record: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Read a single record
   */
  private async readRecord<T = any>(
    operation: DatabaseOperation,
    securityContext: SecurityContext
  ): Promise<DatabaseResponse<T>> {
    try {
      // Add tenant isolation to where clause
      const whereWithContext = {
        ...operation.where,
        tenantId: securityContext.tenantId
      };

      const modelName = this.getPrismaModelName(operation.table);

      const result = await (this.prisma as any)[modelName].findFirst({
        where: whereWithContext,
        include: operation.include
      });

      if (!result) {
        return {
          success: false,
          error: 'Record not found'
        };
      }

      return {
        success: true,
        data: result
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to read record: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Update a record
   */
  private async updateRecord<T = any>(
    operation: DatabaseOperation,
    securityContext: SecurityContext
  ): Promise<DatabaseResponse<T>> {
    try {
      // Add security context and audit trail to data
      // Only add fields that exist in the Prisma schema
      const dataWithContext = {
        ...operation.data,
        // updatedAt is handled by Prisma @updatedAt
      };

      // Add tenant isolation to where clause
      const whereWithContext = {
        ...operation.where,
        tenantId: securityContext.tenantId
      };

      const modelName = this.getPrismaModelName(operation.table);

      const result = await (this.prisma as any)[modelName].update({
        where: whereWithContext,
        data: dataWithContext
      });

      return {
        success: true,
        data: result,
        message: 'Record updated successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to update record: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Delete a record
   */
  private async deleteRecord<T = any>(
    operation: DatabaseOperation,
    securityContext: SecurityContext
  ): Promise<DatabaseResponse<T>> {
    try {
      // Add tenant isolation to where clause
      const whereWithContext = {
        ...operation.where,
        tenantId: securityContext.tenantId
      };

      const modelName = this.getPrismaModelName(operation.table);

      const result = await (this.prisma as any)[modelName].delete({
        where: whereWithContext
      });

      return {
        success: true,
        data: result,
        message: 'Record deleted successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to delete record: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * List records with pagination
   */
  private async listRecords<T = any>(
    operation: DatabaseOperation,
    securityContext: SecurityContext
  ): Promise<DatabaseResponse<T[]>> {
    try {
      // Add tenant isolation to where clause
      const whereWithContext = {
        ...operation.where,
        tenantId: securityContext.tenantId
      };

      const modelName = this.getPrismaModelName(operation.table);

      // Get total count for pagination metadata
      const totalCount = await (this.prisma as any)[modelName].count({
        where: whereWithContext
      });

      const result = await (this.prisma as any)[modelName].findMany({
        where: whereWithContext,
        include: operation.include,
        orderBy: operation.orderBy,
        take: operation.take || 100,
        skip: operation.skip || 0
      });

      const page = Math.floor((operation.skip || 0) / (operation.take || 100)) + 1;
      const pageSize = operation.take || 100;
      const hasMore = (operation.skip || 0) + (operation.take || 100) < totalCount;

      return {
        success: true,
        data: result,
        metadata: {
          totalCount,
          page,
          pageSize,
          hasMore
        }
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to list records: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Validate operation format
   */
  private isValidOperation(operation: DatabaseOperation): boolean {
    if (!operation.operation || !operation.table) {
      return false;
    }

    const validOperations = ['create', 'read', 'update', 'delete', 'list'];
    if (!validOperations.includes(operation.operation)) {
      return false;
    }

    // Validate required fields for each operation
    switch (operation.operation) {
      case 'create':
        return !!operation.data && typeof operation.data === 'object';
      case 'read':
      case 'update':
      case 'delete':
        return !!operation.where && typeof operation.where === 'object';
      case 'list':
        return true;
      default:
        return false;
    }
  }

  /**
   * Check if user has permission for the operation
   */
  private async hasPermission(operation: DatabaseOperation, context: SecurityContext): Promise<{ allowed: boolean; reason?: string }> {
    // Demo user access (temporary for development)
    if (context.userId === 'demo-user-123' && context.tenantId === 'gentic') {
      return { allowed: true };
    }

    // Check if user exists and is active
    const user = await this.prisma.user.findFirst({
      where: { 
        id: context.userId,
        isActive: true
      },
      include: {
        settings: {
          where: { 
            tenantId: context.tenantId,
            key: 'role'
          }
        }
      }
    });

    if (!user) {
      return { allowed: false, reason: 'User not found or inactive' };
    }

    // Check if user has access to this tenant
    const userRole = user.settings[0]?.value;
    if (!userRole) {
      return { allowed: false, reason: 'No role assigned for this tenant' };
    }

    // Check permissions based on role
    const requiredPermissions = this.getRequiredPermissions(operation);
    const userPermissions = await this.getUserPermissions(context.userId, context.tenantId);
    
    const hasPermission = requiredPermissions.every(permission => 
      userPermissions.includes(permission) || userPermissions.includes('*:manage')
    );

    if (!hasPermission) {
      return { 
        allowed: false, 
        reason: `Missing required permissions: ${requiredPermissions.join(', ')}` 
      };
    }

    return { allowed: true };
  }

  /**
   * Get user permissions for a specific tenant
   */
  private async getUserPermissions(userId: string, tenantId: string): Promise<string[]> {
    try {
      // Get user's role assignments
      const userRoles = await this.prisma.wAUserRole.findMany({
        where: {
          userId,
          tenantId,
          isActive: true,
          expiresAt: {
            gte: new Date()
          }
        },
        include: {
          role: true
        }
      });

      const permissions: string[] = [];
      
      for (const userRole of userRoles) {
        if (userRole.role && userRole.role.permissions) {
          permissions.push(...userRole.role.permissions);
        }
      }

      return permissions;
    } catch (error) {
      console.error('Error getting user permissions:', error);
      return [];
    }
  }

  /**
   * Get required permissions for an operation
   */
  private getRequiredPermissions(operation: DatabaseOperation): string[] {
    const tablePermissions: Record<string, string[]> = {
      'wa-agents': ['agent:read', 'agent:write'],
      'wa-knowledge-sources': ['knowledge:read', 'knowledge:write'],
      'wa-conversations': ['conversation:read', 'conversation:write'],
      'wa-workflows': ['workflow:read', 'workflow:write'],
      'wa-analytics': ['analytics:read'],
      'wa-roles': ['rbac:manage'],
      'wa-permissions': ['rbac:manage'],
      'wa-user-roles': ['rbac:manage'],
      'wa-companies': ['company:manage'],
      'wa-users': ['user:manage']
    };

    const operationPermissions: Record<string, 'read' | 'write'> = {
      'create': 'write',
      'read': 'read',
      'update': 'write',
      'delete': 'write',
      'list': 'read'
    };

    const table = operation.table;
    const operationType = operation.operation;

    const tableKey = table as keyof typeof tablePermissions;
    const opKey = operationType as keyof typeof operationPermissions;
    
    if (tablePermissions[tableKey] && operationPermissions[opKey]) {
      const permission = tablePermissions[tableKey].find(p => 
        p.includes(operationPermissions[opKey])
      );
      return permission ? [permission] : [];
    }

    return [];
  }

  /**
   * Get demo user context for development
   */
  static getDemoUserContext(): SecurityContext {
    return {
      userId: 'demo-user-123',
      tenantId: 'gentic',
      permissions: ['*:manage'],
      isAuthenticated: true,
      userRole: 'admin',
      companyId: 'gentic'
    };
  }
}

export default DatabaseService; 