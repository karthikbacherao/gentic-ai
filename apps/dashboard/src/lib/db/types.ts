// Website Agent Database Types

export interface BaseEntity {
  id: string;
  tenantId: string;
  createdBy: string;
  createdAt: Date;
  updatedBy: string;
  updatedAt: Date;
}

// Agent Management
export interface WAAgent extends BaseEntity {
  name: string;
  description: string;
  type: 'customer-support' | 'lead-generation' | 'sales-assistant' | 'hr-assistant' | 'sales-agent' | 'technical-support' | 'appointment-scheduler' | 'custom';
  status: 'draft' | 'active' | 'inactive' | 'archived';
  configuration: {
    personality: string;
    tone: 'professional' | 'friendly' | 'casual' | 'formal';
    language: string;
    maxResponseLength: number;
    enableVoice: boolean;
    enableVideo: boolean;
  };
  knowledgeSourceIds: string[];
  workflowIds: string[];
  deploymentSettings: {
    embedCode: string;
    hostedUrl?: string;
    isPublic: boolean;
    allowedDomains: string[];
  };
  performanceMetrics: {
    totalConversations: number;
    averageResponseTime: number;
    satisfactionScore: number;
    lastActive: Date;
  };
}

// Knowledge Sources
export interface WAKnowledgeSource extends BaseEntity {
  name: string;
  type: 'website' | 'document' | 'database' | 'api' | 'manual';
  status: 'active' | 'inactive' | 'processing' | 'error';
  source: {
    url?: string;
    filePath?: string;
    apiEndpoint?: string;
    databaseConnection?: string;
    content?: string;
  };
  metadata: {
    fileSize?: number;
    fileType?: string;
    lastCrawled?: Date;
    totalDocuments?: number;
    processingStatus: string;
  };
  indexing: {
    isIndexed: boolean;
    indexVersion: string;
    lastIndexed: Date;
    searchableFields: string[];
  };
  accessControl: {
    isPublic: boolean;
    allowedUsers: string[];
    allowedRoles: string[];
  };
}

// Conversations
export interface WAConversation extends BaseEntity {
  agentId: string;
  sessionId: string;
  userId?: string;
  visitorInfo: {
    ipAddress?: string;
    userAgent?: string;
    location?: string;
    referrer?: string;
  };
  status: 'active' | 'completed' | 'abandoned' | 'escalated';
  messages: WAMessage[];
  metadata: {
    startTime: Date;
    endTime?: Date;
    duration?: number;
    messageCount: number;
    escalationReason?: string;
    satisfactionRating?: number;
  };
  tags: string[];
  intent: string;
  sentiment: 'positive' | 'neutral' | 'negative';
}

export interface WAMessage {
  id: string;
  timestamp: Date;
  sender: 'user' | 'agent' | 'system';
  content: string;
  type: 'text' | 'voice' | 'image' | 'file' | 'button';
  metadata?: {
    confidence?: number;
    entities?: any[];
    intent?: string;
    responseTime?: number;
  };
}

// Workflows
export interface WAWorkflow extends BaseEntity {
  name: string;
  description: string;
  type: 'conversation-flow' | 'lead-qualification' | 'support-escalation' | 'data-collection';
  status: 'draft' | 'active' | 'inactive' | 'archived';
  triggers: WAWorkflowTrigger[];
  steps: WAWorkflowStep[];
  conditions: WAWorkflowCondition[];
  actions: WAWorkflowAction[];
  metadata: {
    version: string;
    lastExecuted?: Date;
    executionCount: number;
    averageExecutionTime: number;
  };
}

export interface WAWorkflowTrigger {
  id: string;
  type: 'message' | 'intent' | 'time' | 'external' | 'condition';
  config: any;
}

export interface WAWorkflowStep {
  id: string;
  name: string;
  type: 'message' | 'condition' | 'action' | 'wait' | 'api-call';
  order: number;
  config: any;
  nextSteps: string[];
}

export interface WAWorkflowCondition {
  id: string;
  field: string;
  operator: 'equals' | 'contains' | 'greater-than' | 'less-than' | 'regex';
  value: any;
}

export interface WAWorkflowAction {
  id: string;
  type: 'send-message' | 'update-crm' | 'create-ticket' | 'send-email' | 'webhook';
  config: any;
}

// Analytics
export interface WAAnalytics extends BaseEntity {
  agentId?: string;
  conversationId?: string;
  metricType: 'conversation' | 'performance' | 'engagement' | 'conversion';
  metricName: string;
  metricValue: number;
  metricUnit: string;
  timestamp: Date;
  dimensions: {
    date?: string;
    hour?: number;
    dayOfWeek?: number;
    month?: number;
    year?: number;
    agentType?: string;
    conversationType?: string;
    userSegment?: string;
  };
  metadata?: any;
}

// RBAC
export interface WARole extends BaseEntity {
  name: string;
  description: string;
  isSystem: boolean;
  permissions: string[];
  userCount: number;
  metadata: {
    category: 'admin' | 'manager' | 'analyst' | 'agent' | 'viewer';
    level: number;
    isEditable: boolean;
  };
}

export interface WAPermission extends BaseEntity {
  name: string;
  description: string;
  category: 'agent' | 'knowledge' | 'conversation' | 'workflow' | 'analytics' | 'rbac' | 'settings';
  resource: string;
  action: 'create' | 'read' | 'update' | 'delete' | 'manage';
  isSystem: boolean;
  metadata: {
    scope: 'company' | 'department' | 'user';
    riskLevel: 'low' | 'medium' | 'high';
  };
}

export interface WAUserRole extends BaseEntity {
  userId: string;
  roleId: string;
  assignedBy: string;
  assignedAt: Date;
  expiresAt?: Date;
  isActive: boolean;
  metadata: {
    department?: string;
    location?: string;
    notes?: string;
  };
}

// Company and User Management
export interface WACompany extends BaseEntity {
  name: string;
  description?: string;
  domain?: string;
  logo?: string;
  settings: Record<string, any>;
  status: 'active' | 'inactive' | 'suspended';
  metadata: Record<string, any>;
}

export interface WAUser extends BaseEntity {
  userId: string; // Reference to main User table
  email: string;
  name: string;
  role: 'admin' | 'manager' | 'user' | 'viewer';
  status: 'active' | 'inactive' | 'suspended';
  department?: string;
  avatar?: string;
  preferences: Record<string, any>;
  lastLogin?: Date;
  metadata: Record<string, any>;
}

// API Response Types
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

export interface PaginatedResponse<T = any> extends DatabaseResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Query Types
export interface QueryOptions {
  where?: any;
  include?: any;
  orderBy?: any;
  take?: number;
  skip?: number;
}

export interface CreateOptions {
  data: any;
}

export interface UpdateOptions {
  where: any;
  data: any;
}

export interface DeleteOptions {
  where: any;
}

// Database Operation Types for the db.select().from() pattern
export interface DatabaseSelect {
  select: () => {
    from: (table: TableName) => DatabaseFrom;
  };
}

export interface DatabaseFrom {
  where: (conditions: any) => DatabaseWhere;
  all: () => Promise<any[]>;
}

export interface DatabaseWhere {
  include: (relations: any) => DatabaseInclude;
  all: () => Promise<any[]>;
}

export interface DatabaseInclude {
  orderBy: (sort: any) => DatabaseOrderBy;
  all: () => Promise<any[]>;
}

export interface DatabaseOrderBy {
  take: (limit: number) => DatabaseTake;
  all: () => Promise<any[]>;
}

export interface DatabaseTake {
  skip: (offset: number) => DatabaseSkip;
  all: () => Promise<any[]>;
}

export interface DatabaseSkip {
  all: () => Promise<any[]>;
}

// Hook Types
export interface UseQueryResult<T = any> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  isValidating: boolean;
  mutate: (data?: T, options?: any) => Promise<T | undefined>;
  revalidate: () => void;
}

export interface UseMutationResult<T = any> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  mutate: (data: any) => Promise<T | undefined>;
  reset: () => void;
}

// Table Names for type safety
export type TableName = 
  | 'wa-agents'
  | 'wa-knowledge-sources'
  | 'wa-conversations'
  | 'wa-workflows'
  | 'wa-analytics'
  | 'wa-roles'
  | 'wa-permissions'
  | 'wa-user-roles'
  | 'wa-companies'
  | 'wa-users';

// Operation Types
export type DatabaseOperationType = 'create' | 'read' | 'update' | 'delete' | 'list';

// Error Types
export interface DatabaseError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
}

// Loading States
export interface LoadingState {
  isLoading: boolean;
  isRefreshing: boolean;
  isMutating: boolean;
  progress?: number;
}

// Filter Types
export interface FilterOptions {
  search?: string;
  status?: string;
  type?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  tags?: string[];
  [key: string]: any;
}

// Sort Types
export interface SortOptions {
  field: string;
  direction: 'asc' | 'desc';
}

// Pagination Types
export interface PaginationOptions {
  page: number;
  limit: number;
  total?: number;
} 