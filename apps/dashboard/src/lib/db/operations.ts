/**
 * @deprecated Legacy WA* data layer. Operator surfaces should use `/api/gentic/admin/*`
 * and `Askb*` tables. Retained for demo routes (`/website-agent/*`, `/ai-agent/demo`) only.
 */
// Server-side database operations
// Usage: import { db, waAgents } from '@/lib/db'

import { cache } from 'react';
import { 
  DatabaseOperationType, 
  TableName, 
  DatabaseResponse, 
  QueryOptions,
  DatabaseSelect,
  DatabaseFrom,
  DatabaseWhere,
  DatabaseInclude,
  DatabaseOrderBy,
  DatabaseTake,
  DatabaseSkip,
  WAAgent,
  WAKnowledgeSource,
  WAConversation,
  WAWorkflow,
  WAAnalytics,
  WARole,
  WAPermission,
  WAUserRole,
  WACompany,
  WAUser
} from './types';

// Base API URL for database operations - handle both server and client environments
const getApiBase = () => {
  if (typeof window === 'undefined') {
    // Server-side: use absolute URL
    return 'http://localhost:3000/api/db/ops';
  } else {
    // Client-side: use relative URL
    return '/api/db/ops';
  }
};

// Check if we're in build mode
const isBuildTime = () => {
  return process.env.NODE_ENV === 'production' && 
         (process.env.NEXT_PHASE === 'phase-production-build' || 
          process.env.NEXT_PHASE === 'phase-production-optimize');
};

// Generic database operation function with better error handling
async function dbOperation<T = any>(
  operation: DatabaseOperationType,
  table: TableName,
  options: any = {}
): Promise<T> {
  // Skip database operations during build time
  if (isBuildTime()) {
    console.warn(`Skipping database operation during build: ${operation} on ${table}`);
    return [] as T;
  }

  try {
    const API_BASE = getApiBase();
    const response = await fetch(API_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        operation,
        table,
        ...options,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Database operation failed: ${response.status}`);
    }

    const result: DatabaseResponse<T> = await response.json();
    if (!result.success) {
      throw new Error(result.error || 'Database operation failed');
    }

    return result.data as T;
  } catch (error) {
    console.error(`Database operation error (${operation} on ${table}):`, error);
    // During build time, return empty data instead of throwing
    if (isBuildTime()) {
      return [] as T;
    }
    throw error;
  }
}

// Enhanced select function for server-side data fetching
// This implements the exact pattern requested: db.select().from(table)
export const db: DatabaseSelect = {
  select: () => ({
    from: (table: TableName): DatabaseFrom => ({
      where: (conditions: any): DatabaseWhere => ({
        include: (relations: any): DatabaseInclude => ({
          orderBy: (sort: any): DatabaseOrderBy => ({
            take: (limit: number): DatabaseTake => ({
              skip: (offset: number): DatabaseSkip => ({
                all: () => dbOperation('list', table, { 
                  where: conditions, 
                  include: relations, 
                  orderBy: sort, 
                  take: limit, 
                  skip: offset 
                }),
              }),
              all: () => dbOperation('list', table, { 
                where: conditions, 
                include: relations, 
                orderBy: sort, 
                take: limit 
              }),
            }),
            all: () => dbOperation('list', table, { 
              where: conditions, 
              include: relations, 
              orderBy: sort 
            }),
          }),
          all: () => dbOperation('list', table, { 
            where: conditions, 
            include: relations 
          }),
        }),
        all: () => dbOperation('list', table, { 
          where: conditions 
        }),
      }),
      all: () => dbOperation('list', table),
    }),
  }),
};

// Table-specific operations for website agent entities with proper typing
// These use the API route for both server and client components

export const waAgents = {
  // Create a new agent
  create: cache(async (data: Partial<WAAgent>): Promise<WAAgent> => {
    return dbOperation<WAAgent>('create', 'wa-agents', { data });
  }),

  // Get agent by ID
  getById: cache(async (id: string): Promise<WAAgent> => {
    return dbOperation<WAAgent>('read', 'wa-agents', { where: { id } });
  }),

  // Get all agents
  getAll: cache(async (options?: QueryOptions): Promise<WAAgent[]> => {
    return dbOperation<WAAgent[]>('list', 'wa-agents', options);
  }),

  // Update agent
  update: cache(async (id: string, data: Partial<WAAgent>): Promise<WAAgent> => {
    return dbOperation<WAAgent>('update', 'wa-agents', { where: { id }, data });
  }),

  // Delete agent
  delete: cache(async (id: string): Promise<void> => {
    return dbOperation<void>('delete', 'wa-agents', { where: { id } });
  }),

  // Get agents by type
  getByType: cache(async (type: WAAgent['type']): Promise<WAAgent[]> => {
    return dbOperation<WAAgent[]>('list', 'wa-agents', { where: { type } });
  }),

  // Get active agents
  getActive: cache(async (): Promise<WAAgent[]> => {
    return dbOperation<WAAgent[]>('list', 'wa-agents', { where: { status: 'active' } });
  }),

  // Get agents with pagination
  getPaginated: cache(async (page: number = 1, pageSize: number = 20, filters?: any): Promise<{ data: WAAgent[], pagination: any }> => {
    const skip = (page - 1) * pageSize;
    return dbOperation<{ data: WAAgent[], pagination: any }>('list', 'wa-agents', { 
      where: filters, 
      take: pageSize, 
      skip,
      orderBy: { createdAt: 'desc' }
    });
  }),
};

export const waKnowledgeSources = {
  // Create a new knowledge source
  create: cache(async (data: Partial<WAKnowledgeSource>): Promise<WAKnowledgeSource> => {
    return dbOperation<WAKnowledgeSource>('create', 'wa-knowledge-sources', { data });
  }),

  // Get knowledge source by ID
  getById: cache(async (id: string): Promise<WAKnowledgeSource> => {
    return dbOperation<WAKnowledgeSource>('read', 'wa-knowledge-sources', { where: { id } });
  }),

  // Get all knowledge sources
  getAll: cache(async (options?: QueryOptions): Promise<WAKnowledgeSource[]> => {
    return dbOperation<WAKnowledgeSource[]>('list', 'wa-knowledge-sources', options);
  }),

  // Update knowledge source
  update: cache(async (id: string, data: Partial<WAKnowledgeSource>): Promise<WAKnowledgeSource> => {
    return dbOperation<WAKnowledgeSource>('update', 'wa-knowledge-sources', { where: { id }, data });
  }),

  // Delete knowledge source
  delete: cache(async (id: string): Promise<void> => {
    return dbOperation<void>('delete', 'wa-knowledge-sources', { where: { id } });
  }),

  // Get knowledge sources by type
  getByType: cache(async (type: WAKnowledgeSource['type']): Promise<WAKnowledgeSource[]> => {
    return dbOperation<WAKnowledgeSource[]>('list', 'wa-knowledge-sources', { where: { type } });
  }),

  // Get active knowledge sources
  getActive: cache(async (): Promise<WAKnowledgeSource[]> => {
    return dbOperation<WAKnowledgeSource[]>('list', 'wa-knowledge-sources', { where: { status: 'active' } });
  }),
};

export const waConversations = {
  // Create a new conversation
  create: cache(async (data: Partial<WAConversation>): Promise<WAConversation> => {
    return dbOperation<WAConversation>('create', 'wa-conversations', { data });
  }),

  // Get conversation by ID
  getById: cache(async (id: string): Promise<WAConversation> => {
    return dbOperation<WAConversation>('read', 'wa-conversations', { where: { id } });
  }),

  // Get all conversations
  getAll: cache(async (options?: QueryOptions): Promise<WAConversation[]> => {
    return dbOperation<WAConversation[]>('list', 'wa-conversations', options);
  }),

  // Update conversation
  update: cache(async (id: string, data: Partial<WAConversation>): Promise<WAConversation> => {
    return dbOperation<WAConversation>('update', 'wa-conversations', { where: { id }, data });
  }),

  // Delete conversation
  delete: cache(async (id: string): Promise<void> => {
    return dbOperation<void>('delete', 'wa-conversations', { where: { id } });
  }),

  // Get conversations by agent
  getByAgent: cache(async (agentId: string): Promise<WAConversation[]> => {
    return dbOperation<WAConversation[]>('list', 'wa-conversations', { where: { agentId } });
  }),

  // Get conversations by status
  getByStatus: cache(async (status: WAConversation['status']): Promise<WAConversation[]> => {
    return dbOperation<WAConversation[]>('list', 'wa-conversations', { where: { status } });
  }),

  // Get recent conversations
  getRecent: cache(async (limit: number = 10): Promise<WAConversation[]> => {
    return dbOperation<WAConversation[]>('list', 'wa-conversations', { 
      take: limit, 
      orderBy: { updatedAt: 'desc' } 
    });
  }),
};

export const waWorkflows = {
  // Create a new workflow
  create: cache(async (data: Partial<WAWorkflow>): Promise<WAWorkflow> => {
    return dbOperation<WAWorkflow>('create', 'wa-workflows', { data });
  }),

  // Get workflow by ID
  getById: cache(async (id: string): Promise<WAWorkflow> => {
    return dbOperation<WAWorkflow>('read', 'wa-workflows', { where: { id } });
  }),

  // Get all workflows
  getAll: cache(async (options?: QueryOptions): Promise<WAWorkflow[]> => {
    return dbOperation<WAWorkflow[]>('list', 'wa-workflows', options);
  }),

  // Update workflow
  update: cache(async (id: string, data: Partial<WAWorkflow>): Promise<WAWorkflow> => {
    return dbOperation<WAWorkflow>('update', 'wa-workflows', { where: { id }, data });
  }),

  // Delete workflow
  delete: cache(async (id: string): Promise<void> => {
    return dbOperation<void>('delete', 'wa-workflows', { where: { id } });
  }),

  // Get workflows by type
  getByType: cache(async (type: WAWorkflow['type']): Promise<WAWorkflow[]> => {
    return dbOperation<WAWorkflow[]>('list', 'wa-workflows', { where: { type } });
  }),

  // Get active workflows
  getActive: cache(async (): Promise<WAWorkflow[]> => {
    return dbOperation<WAWorkflow[]>('list', 'wa-workflows', { where: { status: 'active' } });
  }),
};

export const waAnalytics = {
  // Create analytics entry
  create: cache(async (data: Partial<WAAnalytics>): Promise<WAAnalytics> => {
    return dbOperation<WAAnalytics>('create', 'wa-analytics', { data });
  }),

  // Get analytics by ID
  getById: cache(async (id: string): Promise<WAAnalytics> => {
    return dbOperation<WAAnalytics>('read', 'wa-analytics', { where: { id } });
  }),

  // Get analytics by type
  getByType: cache(async (metricType: WAAnalytics['metricType']): Promise<WAAnalytics[]> => {
    return dbOperation<WAAnalytics[]>('list', 'wa-analytics', { where: { metricType } });
  }),

  // Get analytics by agent
  getByAgent: cache(async (agentId: string): Promise<WAAnalytics[]> => {
    return dbOperation<WAAnalytics[]>('list', 'wa-analytics', { where: { agentId } });
  }),

  // Get analytics by date range
  getByDateRange: cache(async (startDate: Date, endDate: Date): Promise<WAAnalytics[]> => {
    return dbOperation<WAAnalytics[]>('list', 'wa-analytics', { 
      where: { 
        timestamp: { 
          gte: startDate, 
          lte: endDate 
        } 
      },
      orderBy: { timestamp: 'asc' }
    });
  }),

  // Get performance metrics
  getPerformanceMetrics: cache(async (agentId?: string, days: number = 30): Promise<WAAnalytics[]> => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return dbOperation<WAAnalytics[]>('list', 'wa-analytics', { 
      where: { 
        metricType: 'performance',
        ...(agentId && { agentId }),
        timestamp: { 
          gte: startDate, 
          lte: endDate 
        } 
      },
      orderBy: { timestamp: 'desc' }
    });
  }),
};

export const waRoles = {
  // Create a new role
  create: cache(async (data: Partial<WARole>): Promise<WARole> => {
    return dbOperation<WARole>('create', 'wa-roles', { data });
  }),

  // Get role by ID
  getById: cache(async (id: string): Promise<WARole> => {
    return dbOperation<WARole>('read', 'wa-roles', { where: { id } });
  }),

  // Get all roles
  getAll: cache(async (options?: QueryOptions): Promise<WARole[]> => {
    return dbOperation<WARole[]>('list', 'wa-roles', options);
  }),

  // Update role
  update: cache(async (id: string, data: Partial<WARole>): Promise<WARole> => {
    return dbOperation<WARole>('update', 'wa-roles', { where: { id }, data });
  }),

  // Delete role
  delete: cache(async (id: string): Promise<void> => {
    return dbOperation<void>('delete', 'wa-roles', { where: { id } });
  }),

  // Get system roles
  getSystemRoles: cache(async (): Promise<WARole[]> => {
    return dbOperation<WARole[]>('list', 'wa-roles', { where: { isSystem: true } });
  }),
};

export const waPermissions = {
  // Create a new permission
  create: cache(async (data: Partial<WAPermission>): Promise<WAPermission> => {
    return dbOperation<WAPermission>('create', 'wa-permissions', { data });
  }),

  // Get permission by ID
  getById: cache(async (id: string): Promise<WAPermission> => {
    return dbOperation<WAPermission>('read', 'wa-permissions', { where: { id } });
  }),

  // Get all permissions
  getAll: cache(async (options?: QueryOptions): Promise<WAPermission[]> => {
    return dbOperation<WAPermission[]>('list', 'wa-permissions', options);
  }),

  // Update permission
  update: cache(async (id: string, data: Partial<WAPermission>): Promise<WAPermission> => {
    return dbOperation<WAPermission>('update', 'wa-permissions', { where: { id }, data });
  }),

  // Delete permission
  delete: cache(async (id: string): Promise<void> => {
    return dbOperation<void>('delete', 'wa-permissions', { where: { id } });
  }),

  // Get permissions by category
  getByCategory: cache(async (category: WAPermission['category']): Promise<WAPermission[]> => {
    return dbOperation<WAPermission[]>('list', 'wa-permissions', { where: { category } });
  }),

  // Get permissions by resource
  getByResource: cache(async (resource: string): Promise<WAPermission[]> => {
    return dbOperation<WAPermission[]>('list', 'wa-permissions', { where: { resource } });
  }),
};

export const waUserRoles = {
  // Assign role to user
  assignRole: cache(async (data: Partial<WAUserRole>): Promise<WAUserRole> => {
    return dbOperation<WAUserRole>('create', 'wa-user-roles', { data });
  }),

  // Get user role by ID
  getById: cache(async (id: string): Promise<WAUserRole> => {
    return dbOperation<WAUserRole>('read', 'wa-user-roles', { where: { id } });
  }),

  // Get user roles by user ID
  getByUserId: cache(async (userId: string): Promise<WAUserRole[]> => {
    return dbOperation<WAUserRole[]>('list', 'wa-user-roles', { where: { userId } });
  }),

  // Get user roles by role ID
  getByRoleId: cache(async (roleId: string): Promise<WAUserRole[]> => {
    return dbOperation<WAUserRole[]>('list', 'wa-user-roles', { where: { roleId } });
  }),

  // Update user role
  update: cache(async (id: string, data: Partial<WAUserRole>): Promise<WAUserRole> => {
    return dbOperation<WAUserRole>('update', 'wa-user-roles', { where: { id }, data });
  }),

  // Remove role from user
  removeRole: cache(async (id: string): Promise<void> => {
    return dbOperation<void>('delete', 'wa-user-roles', { where: { id } });
  }),

  // Get active user roles
  getActive: cache(async (): Promise<WAUserRole[]> => {
    return dbOperation<WAUserRole[]>('list', 'wa-user-roles', { where: { isActive: true } });
  }),
};

export const waCompanies = {
  // Create a new company
  create: cache(async (data: Partial<WACompany>): Promise<WACompany> => {
    return dbOperation<WACompany>('create', 'wa-companies', { data });
  }),

  // Get company by ID
  getById: cache(async (id: string): Promise<WACompany> => {
    return dbOperation<WACompany>('read', 'wa-companies', { where: { id } });
  }),

  // Get company by tenant ID
  getByTenantId: cache(async (tenantId: string): Promise<WACompany> => {
    return dbOperation<WACompany>('read', 'wa-companies', { where: { tenantId } });
  }),

  // Get all companies
  getAll: cache(async (options?: QueryOptions): Promise<WACompany[]> => {
    return dbOperation<WACompany[]>('list', 'wa-companies', options);
  }),

  // Update company
  update: cache(async (id: string, data: Partial<WACompany>): Promise<WACompany> => {
    return dbOperation<WACompany>('update', 'wa-companies', { where: { id }, data });
  }),

  // Delete company
  delete: cache(async (id: string): Promise<void> => {
    return dbOperation<void>('delete', 'wa-companies', { where: { id } });
  }),

  // Get active companies
  getActive: cache(async (): Promise<WACompany[]> => {
    return dbOperation<WACompany[]>('list', 'wa-companies', { where: { status: 'active' } });
  }),
};

export const waUsers = {
  // Create a new user
  create: cache(async (data: Partial<WAUser>): Promise<WAUser> => {
    return dbOperation<WAUser>('create', 'wa-users', { data });
  }),

  // Get user by ID
  getById: cache(async (id: string): Promise<WAUser> => {
    return dbOperation<WAUser>('read', 'wa-users', { where: { id } });
  }),

  // Get user by tenant ID and user ID
  getByTenantAndUserId: cache(async (tenantId: string, userId: string): Promise<WAUser> => {
    return dbOperation<WAUser>('read', 'wa-users', { where: { tenantId, userId } });
  }),

  // Get all users
  getAll: cache(async (options?: QueryOptions): Promise<WAUser[]> => {
    return dbOperation<WAUser[]>('list', 'wa-users', options);
  }),

  // Update user
  update: cache(async (id: string, data: Partial<WAUser>): Promise<WAUser> => {
    return dbOperation<WAUser>('update', 'wa-users', { where: { id }, data });
  }),

  // Delete user
  delete: cache(async (id: string): Promise<void> => {
    return dbOperation<void>('delete', 'wa-users', { where: { id } });
  }),

  // Get users by role
  getByRole: cache(async (role: WAUser['role']): Promise<WAUser[]> => {
    return dbOperation<WAUser[]>('list', 'wa-users', { where: { role } });
  }),

  // Get active users
  getActive: cache(async (): Promise<WAUser[]> => {
    return dbOperation<WAUser[]>('list', 'wa-users', { where: { status: 'active' } });
  }),

  // Get users by department
  getByDepartment: cache(async (department: string): Promise<WAUser[]> => {
    return dbOperation<WAUser[]>('list', 'wa-users', { where: { department } });
  }),
}; 