/**
 * @deprecated Legacy WA* data layer for demo routes only (`/ai-agent/demo`, `/website-agent/*`, `/askable/*`).
 * Operator routes must use `/api/gentic/admin/*` and import loading UI from `@/lib/ui/loading-states`.
 */
// Database operations and hooks for website agent entities
// Server-side: import { db, waAgents } from '@/lib/db'
// Client-side: import { useAgents, useAgent } from '@/lib/db'
// Overview page: import { getOverviewStats, getRecentAgents } from '@/lib/db/overview'
// Agents page: import { getAgentsStats, getAgentsList, getAgentById } from '@/lib/db/agents'
// Create Agent page: import { getAgentTemplates, getKnowledgeSources, getWorkflows, createAgent } from '@/lib/db'

// Server-side operations (for Server Components)
export { db, waAgents, waKnowledgeSources, waConversations, waWorkflows, waAnalytics, waRoles, waPermissions, waUserRoles, waCompanies, waUsers } from './operations';

// Agents-specific data access functions
export {
  getAgentsStats,
  getAgentsList,
  getAgentById,
  getAgentCategories,
  getAgentStatuses,
  getAgentTypes
} from './agents';

// Create Agent page data access functions
export {
  getAgentTemplates,
  getKnowledgeSources,
  getWorkflows,
  createAgent,
  getAgentCategories as getCreateAgentCategories,
  getAgentTypes as getCreateAgentTypes
} from './createAgent';

// Templates page data access functions
export {
  getTemplates,
  getTemplateCategories,
  getTemplateStats
} from './templates';

// Client-side hooks (for Client Components)
export {
  useAgents,
  useAgent,
  useKnowledgeSources,
  useConversations,
  useWorkflows,
  useAnalytics,
  usePerformanceMetrics,
  useRoles,
  useUserRoles,
  useCompanies,
  useCompany,
  useUsers,
  useUser,
  useDatabaseOperation
} from './hooks';

// Loading and UI components
export {
  LoadingSpinner,
  AgentCardSkeleton,
  ConversationSkeleton,
  AnalyticsCardSkeleton,
  TableRowSkeleton,
  UserCardSkeleton,
  WorkflowCardSkeleton,
  ListSkeleton,
  ErrorState,
  EmptyState,
  CreateAgentSkeleton,
  TemplatesSkeleton,
  AIAgentDashboardSkeleton
} from './components/LoadingStates';

// Re-export types for convenience
export type { 
  DatabaseOperationType, 
  DatabaseResponse, 
  WAAgent,
  WAKnowledgeSource,
  WAConversation,
  WAWorkflow,
  WAAnalytics,
  WARole,
  WAPermission,
  WAUserRole,
  WACompany,
  WAUser,
  UseQueryResult,
  UseMutationResult,
  QueryOptions
} from './types'; 