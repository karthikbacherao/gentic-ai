import type { PrismaClient } from '../../generated/client';
import prisma from '../../prisma/prisma';

export interface DatabaseOperation {
  operation: 'create' | 'read' | 'update' | 'delete' | 'list' | 'upsert';
  table: string;
  data?: any;
  where?: any;
  include?: any;
  orderBy?: any;
  take?: number;
  skip?: number;
  updateData?: any;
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

  constructor(client?: PrismaClient) {
    this.prisma = client ?? prisma;
  }

  /**
   * Map API table names to Prisma model names
   */
  private getPrismaModelName(tableName: string): string {
    // Map API table keys to Prisma Client property names (camelCase of model)
    const tableMapping: Record<string, string> = {
      'wa-agents': 'wAAgent',
      'wa-knowledge-sources': 'wAKnowledgeSource',
      'wa-conversations': 'wAConversation',
      'wa-workflows': 'wAWorkflow',
      'wa-analytics': 'wAAnalytics',
      'wa-roles': 'wARole',
      'wa-permissions': 'wAPermission',
      'wa-user-roles': 'wAUserRole',
      'wa-companies': 'wACompany',
      'wa-users': 'wAUser',
      // Askable mappings
        'askb-websites': 'askbWebsite',
        'askb-knowledge-sources': 'askbKnowledgeSource',
        'askb-agents': 'askbAgent',
        'askb-settings': 'askbSettings',
        'askb-user-roles': 'askbUserRole',
        'askb-discovered-urls': 'askbDiscoveredUrl'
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
        case 'upsert':
          return await this.upsertRecord(operation, securityContext) as DatabaseResponse<T>;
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
   * Upsert a record (update if exists, else create)
   */
  private async upsertRecord<T = any>(
    operation: DatabaseOperation,
    securityContext: SecurityContext
  ): Promise<DatabaseResponse<T>> {
    try {
      // Build unique where for upsert. Prefer compound unique if available.
      const modelName = this.getPrismaModelName(operation.table);
      let whereUnique: any = {
        ...operation.where,
      };
      // Special-case AskbSettings: unique on (tenantId,userId,key)
      if (modelName === 'askbSettings' && operation.where?.key) {
        whereUnique = {
          tenantId_userId_key: {
            tenantId: securityContext.tenantId,
            userId: securityContext.userId,
            key: operation.where.key,
          },
        };
      } else {
        // fallback: include context fields directly
        whereUnique = {
          ...operation.where,
          tenantId: securityContext.tenantId,
          userId: securityContext.userId,
        };
      }

      const dataWithContext = {
        ...operation.data,
        tenantId: securityContext.tenantId,
        userId: securityContext.userId,
      };

      const updateData = operation.updateData ?? operation.data ?? {};

      const result = await (this.prisma as any)[modelName].upsert({
        where: whereUnique,
        create: dataWithContext,
        update: updateData,
      });

      return { success: true, data: result };
    } catch (error) {
      return {
        success: false,
        error: `Failed to upsert record: ${error instanceof Error ? error.message : 'Unknown error'}`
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

    const validOperations = ['create', 'read', 'update', 'delete', 'list', 'upsert'];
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
      case 'upsert':
        return !!operation.where && typeof operation.where === 'object' && !!operation.data && typeof operation.data === 'object';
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

    // For Askable tables, use simplified permission checking
    if (operation.table.startsWith('askb-')) {
      // Check if user has access to this tenant via askbUserRole
      const userRole = await this.prisma.askbUserRole.findFirst({
        where: {
          email: context.userId, // This should be email, not userId
          tenantId: context.tenantId,
          isActive: true
        }
      });

      if (!userRole) {
        // Try to find by userId if email lookup fails
        const user = await this.prisma.user.findUnique({
          where: { id: context.userId }
        });
        
        if (user && user.email) {
          const userRoleByEmail = await this.prisma.askbUserRole.findFirst({
            where: {
              email: user.email,
              tenantId: context.tenantId,
              isActive: true
            }
          });
          
          if (userRoleByEmail) {
            return { allowed: true }; // User has access to this tenant
          }
        }
        
        return { allowed: false, reason: 'No role assigned for this tenant' };
      }

      return { allowed: true }; // User has access to this tenant
    }

    // For other tables, use the existing permission system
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
      'wa-users': ['user:manage'],
      // Askable permissions (simple)
      'askb-websites': ['agent:write'],
      'askb-knowledge-sources': ['knowledge:write'],
      'askb-agents': ['agent:write'],
      'askb-settings': ['agent:write'],
      'askb-user-roles': ['user:manage'],
      'askb-discovered-urls': ['agent:write']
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