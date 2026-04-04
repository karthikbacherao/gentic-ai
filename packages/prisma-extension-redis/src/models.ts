/**
 * Prisma model names (PascalCase) that participate in Redis auto-cache.
 * All other models are listed in excludedModels so only these receive TTL/SWR.
 */
export const REDIS_CACHED_MODELS = [
  /** Hot path: widget-session, voice proxy, WS, Exotel — 7d TTL */
  'AskbAgent',
  'AskbWebsite',
  'AskbKnowledgeSource',
  'AskbSettings',
  'AskbUserRole',
  'AskbDiscoveredUrl',
  /** Dashboard / knowledge-source hot reads */
  'WAAgent',
  'WAKnowledgeSource',
] as const;

/** Every Prisma model in packages/database schema — keep in sync with schema.prisma */
export const ALL_PRISMA_MODEL_NAMES = [
  'Account',
  'Session',
  'User',
  'Customers',
  'VerificationToken',
  'Task',
  'TaskBilling',
  'Config',
  'Files',
  'ApiKey',
  'Agent',
  'AgentTask',
  'UserSettings',
  'ServiceToken',
  'Workflow',
  'WorkflowStep',
  'WorkflowUpdate',
  'TESTCustomer',
  'TESTProduct',
  'TESTTransaction',
  'TESTCustomerReview',
  'BearerToken',
  'WAAgent',
  'WAKnowledgeSource',
  'WAConversation',
  'WAWorkflow',
  'WAAnalytics',
  'WARole',
  'WAPermission',
  'WAUserRole',
  'WACompany',
  'WAUser',
  'AskbWebsite',
  'AskbKnowledgeSource',
  'AskbAgent',
  'AskbSettings',
  'AskbUserRole',
  'AskbDiscoveredUrl',
  'AskbDocument',
  'AskbWidgetAnalyticsEvent',
  'Waitlist',
  'AskCdBusinessLead',
  'AskCdPersonLead',
  'AskCdEmailEvent',
  'OBAgent',
  'OBAgentQuestion',
  'OBAgentSession',
  'OBAgentResponse',
  'OBAgentAnalytics',
  'OBAgentTemplate',
] as const;

export const EXCLUDED_FROM_AUTO_CACHE = ALL_PRISMA_MODEL_NAMES.filter(
  (m) => !(REDIS_CACHED_MODELS as readonly string[]).includes(m)
);

/**
 * Delegate models that skip post-mutation cascade SCAN+UNLINK; call sites must pass `uncache`
 * via {@link uncacheOptionsForModel} (only allowed for models in this list).
 */
export const REDIS_SKIP_INVALIDATION = ['AskbAgent'] as const;

export function isModelInRedisSkipInvalidationList(model: string): boolean {
  const m = model.toLowerCase();
  return (REDIS_SKIP_INVALIDATION as readonly string[]).some((x) => x.toLowerCase() === m);
}
