// Client-side data fetching hooks for website agent entities
// Supports both SWR and React's use hook patterns
'use client';
import { useState, useEffect } from 'react';
import useSWR, { SWRConfiguration } from 'swr';
import {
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
  LoadingState,
  DatabaseOperationType,
  TableName,
  QueryOptions
} from './types';

// Base API URL for database operations
const API_BASE = '/api/db/ops';

// Generic fetcher function for SWR
const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch data');
  }
  const result = await response.json();
  if (!result.success) {
    throw new Error(result.error || 'Failed to fetch data');
  }
  return result.data;
};

// Generic POST fetcher for mutations
const postFetcher = async (url: string, data: any) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to perform operation');
  }
  
  const result = await response.json();
  if (!result.success) {
    throw new Error(result.error || 'Failed to perform operation');
  }
  
  return result.data;
};

// Generic database operation hook with enhanced loading states
export function useDatabaseOperation<T = any>(
  operation: DatabaseOperationType,
  table: TableName,
  options: any = {},
  swrConfig?: SWRConfiguration
): UseMutationResult<T> {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const mutate = async (operationData?: any) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await postFetcher(API_BASE, {
        operation,
        table,
        ...options,
        ...operationData,
      });
      setData(result);
      setIsLoading(false);
      return result;
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error');
      setError(error);
      setIsLoading(false);
      throw error;
    }
  };

  const reset = () => {
    setData(undefined);
    setError(null);
    setIsLoading(false);
  };

  return {
    data,
    error,
    isLoading,
    mutate,
    reset,
  };
}

// Website Agent Hooks with proper TypeScript support

// Agents
export function useAgents(options?: QueryOptions, swrConfig?: SWRConfiguration): UseQueryResult<WAAgent[]> & {
  createAgent: (agentData: Partial<WAAgent>) => Promise<WAAgent>;
  updateAgent: (id: string, agentData: Partial<WAAgent>) => Promise<WAAgent>;
  deleteAgent: (id: string) => Promise<void>;
} {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    options ? [`agents`, options] : 'agents',
    () => fetcher(`${API_BASE}?table=wa-agents&operation=list&${new URLSearchParams(options as Record<string, string>).toString()}`),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      ...swrConfig,
    }
  );

  const createAgent = async (agentData: Partial<WAAgent>) => {
    const newAgent = await postFetcher(API_BASE, {
      operation: 'create',
      table: 'wa-agents',
      data: agentData,
    });
    mutate([...(data || []), newAgent]);
    return newAgent;
  };

  const updateAgent = async (id: string, agentData: Partial<WAAgent>) => {
    const updatedAgent = await postFetcher(API_BASE, {
      operation: 'update',
      table: 'wa-agents',
      where: { id },
      data: agentData,
    });
    mutate(data?.map((agent: WAAgent) => agent.id === id ? updatedAgent : agent));
    return updatedAgent;
  };

  const deleteAgent = async (id: string) => {
    await postFetcher(API_BASE, {
      operation: 'delete',
      table: 'wa-agents',
      where: { id },
    });
    mutate(data?.filter((agent: WAAgent) => agent.id !== id));
  };

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    revalidate: () => mutate(),
    createAgent,
    updateAgent,
    deleteAgent,
  };
}

export function useAgent(id: string, swrConfig?: SWRConfiguration): UseQueryResult<WAAgent> & {
  updateAgent: (agentData: Partial<WAAgent>) => Promise<WAAgent>;
} {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    id ? `agent-${id}` : null,
    () => fetcher(`${API_BASE}?table=wa-agents&operation=read&where=${JSON.stringify({ id })}`),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      ...swrConfig,
    }
  );

  const updateAgent = async (agentData: Partial<WAAgent>) => {
    const updatedAgent = await postFetcher(API_BASE, {
      operation: 'update',
      table: 'wa-agents',
      where: { id },
      data: agentData,
    });
    mutate(updatedAgent);
    return updatedAgent;
  };

  const revalidate = () => mutate();

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    revalidate,
    updateAgent,
  };
}

// Knowledge Sources
export function useKnowledgeSources(options?: QueryOptions, swrConfig?: SWRConfiguration): UseQueryResult<WAKnowledgeSource[]> & {
  createKnowledgeSource: (knowledgeData: Partial<WAKnowledgeSource>) => Promise<WAKnowledgeSource>;
  updateKnowledgeSource: (id: string, knowledgeData: Partial<WAKnowledgeSource>) => Promise<WAKnowledgeSource>;
  deleteKnowledgeSource: (id: string) => Promise<void>;
} {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    options ? [`knowledge-sources`, options] : 'knowledge-sources',
    () => fetcher(`${API_BASE}?table=wa-knowledge-sources&operation=list&${new URLSearchParams(options as unknown as Record<string, string>).toString()}`),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      ...swrConfig,
    }
  );
  const revalidate = () => mutate();

  const createKnowledgeSource = async (knowledgeData: Partial<WAKnowledgeSource>) => {
    const newKnowledgeSource = await postFetcher(API_BASE, {
      operation: 'create',
      table: 'wa-knowledge-sources',
      data: knowledgeData,
    });
    mutate([...(data || []), newKnowledgeSource]);
    return newKnowledgeSource;
  };

  const updateKnowledgeSource = async (id: string, knowledgeData: Partial<WAKnowledgeSource>) => {
    const updatedKnowledgeSource = await postFetcher(API_BASE, {
      operation: 'update',
      table: 'wa-knowledge-sources',
      where: { id },
      data: knowledgeData,
    });
    mutate(data?.map((ks: WAKnowledgeSource) => ks.id === id ? updatedKnowledgeSource : ks));
    return updatedKnowledgeSource;
  };

  const deleteKnowledgeSource = async (id: string) => {
    await postFetcher(API_BASE, {
      operation: 'delete',
      table: 'wa-knowledge-sources',
      where: { id },
    });
    mutate(data?.filter((ks: WAKnowledgeSource) => ks.id !== id));
  };

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    revalidate,
    createKnowledgeSource,
    updateKnowledgeSource,
    deleteKnowledgeSource,
  };
}

// Conversations
export function useConversations(options?: QueryOptions, swrConfig?: SWRConfiguration): UseQueryResult<WAConversation[]> & {
  createConversation: (conversationData: Partial<WAConversation>) => Promise<WAConversation>;
  updateConversation: (id: string, conversationData: Partial<WAConversation>) => Promise<WAConversation>;
  deleteConversation: (id: string) => Promise<void>;
} {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    options ? [`conversations`, options] : 'conversations',
    () => fetcher(`${API_BASE}?table=wa-conversations&operation=list&${new URLSearchParams(options as unknown as Record<string, string>).toString()}`),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      ...swrConfig,
    }
  );
  const revalidate = () => mutate();

  const createConversation = async (conversationData: Partial<WAConversation>) => {
    const newConversation = await postFetcher(API_BASE, {
      operation: 'create',
      table: 'wa-conversations',
      data: conversationData,
    });
    mutate([...(data || []), newConversation]);
    return newConversation;
  };

  const updateConversation = async (id: string, conversationData: Partial<WAConversation>) => {
    const updatedConversation = await postFetcher(API_BASE, {
      operation: 'update',
      table: 'wa-conversations',
      where: { id },
      data: conversationData,
    });
    mutate(data?.map((conv: WAConversation) => conv.id === id ? updatedConversation : conv));
    return updatedConversation;
  };

  const deleteConversation = async (id: string) => {
    await postFetcher(API_BASE, {
      operation: 'delete',
      table: 'wa-conversations',
      where: { id },
    });
    mutate(data?.filter((conv: WAConversation) => conv.id !== id));
  };

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    revalidate,
    createConversation,
    updateConversation,
    deleteConversation,
  };
}

// Workflows
export function useWorkflows(options?: QueryOptions, swrConfig?: SWRConfiguration): UseQueryResult<WAWorkflow[]> & {
  createWorkflow: (workflowData: Partial<WAWorkflow>) => Promise<WAWorkflow>;
  updateWorkflow: (id: string, workflowData: Partial<WAWorkflow>) => Promise<WAWorkflow>;
  deleteWorkflow: (id: string) => Promise<void>;
} {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    options ? [`workflows`, options] : 'workflows',
    () => fetcher(`${API_BASE}?table=wa-workflows&operation=list&${new URLSearchParams(options as unknown as Record<string, string>).toString()}`),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      ...swrConfig,
    }
  );
  const revalidate = () => mutate();

  const createWorkflow = async (workflowData: Partial<WAWorkflow>) => {
    const newWorkflow = await postFetcher(API_BASE, {
      operation: 'create',
      table: 'wa-workflows',
      data: workflowData,
    });
    mutate([...(data || []), newWorkflow]);
    return newWorkflow;
  };

  const updateWorkflow = async (id: string, workflowData: Partial<WAWorkflow>) => {
    const updatedWorkflow = await postFetcher(API_BASE, {
      operation: 'update',
      table: 'wa-workflows',
      where: { id },
      data: workflowData,
    });
    mutate(data?.map((wf: WAWorkflow) => wf.id === id ? updatedWorkflow : wf));
    return updatedWorkflow;
  };

  const deleteWorkflow = async (id: string) => {
    await postFetcher(API_BASE, {
      operation: 'delete',
      table: 'wa-workflows',
      where: { id },
    });
    mutate(data?.filter((wf: WAWorkflow) => wf.id !== id));
  };

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    revalidate,
    createWorkflow,
    updateWorkflow,
    deleteWorkflow,
  };
}

// Analytics
export function useAnalytics(options?: QueryOptions, swrConfig?: SWRConfiguration): UseQueryResult<WAAnalytics[]> & {
  createAnalytics: (analyticsData: Partial<WAAnalytics>) => Promise<WAAnalytics>;
} {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    options ? [`analytics`, options] : 'analytics',
    () => fetcher(`${API_BASE}?table=wa-analytics&operation=list&${new URLSearchParams(options as unknown as Record<string, string>).toString()}`),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      ...swrConfig,
    }
  );
  const revalidate = () => mutate();

  const createAnalytics = async (analyticsData: Partial<WAAnalytics>) => {
    const newAnalytics = await postFetcher(API_BASE, {
      operation: 'create',
      table: 'wa-analytics',
      data: analyticsData,
    });
    mutate([...(data || []), newAnalytics]);
    return newAnalytics;
  };

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    revalidate,
    createAnalytics,
  };
}

// Performance Metrics
export function usePerformanceMetrics(agentId?: string, days: number = 30, swrConfig?: SWRConfiguration): UseQueryResult<WAAnalytics[]> {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    agentId ? `performance-metrics-${agentId}-${days}` : null,
    () => {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
      return fetcher(`${API_BASE}?table=wa-analytics&operation=list&where=${JSON.stringify({
        metricType: 'performance',
        agentId,
        timestamp: { gte: startDate, lte: endDate }
      })}&orderBy=${JSON.stringify({ timestamp: 'desc' })}`);
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      ...swrConfig,
    }
  );
  const revalidate = () => mutate();

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    revalidate,
  };
}

// Roles
export function useRoles(options?: QueryOptions, swrConfig?: SWRConfiguration): UseQueryResult<WARole[]> & {
  createRole: (roleData: Partial<WARole>) => Promise<WARole>;
  updateRole: (id: string, roleData: Partial<WARole>) => Promise<WARole>;
  deleteRole: (id: string) => Promise<void>;
} {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    options ? [`roles`, options] : 'roles',
    () => fetcher(`${API_BASE}?table=wa-roles&operation=list&${new URLSearchParams(options as unknown as Record<string, string>).toString()}`),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      ...swrConfig,
    }
  );
  const revalidate = () => mutate();

  const createRole = async (roleData: Partial<WARole>) => {
    const newRole = await postFetcher(API_BASE, {
      operation: 'create',
      table: 'wa-roles',
      data: roleData,
    });
    mutate([...(data || []), newRole]);
    return newRole;
  };

  const updateRole = async (id: string, roleData: Partial<WARole>) => {
    const updatedRole = await postFetcher(API_BASE, {
      operation: 'update',
      table: 'wa-roles',
      where: { id },
      data: roleData,
    });
    mutate(data?.map((role: WARole) => role.id === id ? updatedRole : role));
    return updatedRole;
  };

  const deleteRole = async (id: string) => {
    await postFetcher(API_BASE, {
      operation: 'delete',
      table: 'wa-roles',
      where: { id },
    });
    mutate(data?.filter((role: WARole) => role.id !== id));
  };

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    revalidate,
    createRole,
    updateRole,
    deleteRole,
  };
}

// User Roles
export function useUserRoles(userId?: string, swrConfig?: SWRConfiguration): UseQueryResult<WAUserRole[]> & {
  assignRole: (roleData: Partial<WAUserRole>) => Promise<WAUserRole>;
  removeRole: (id: string) => Promise<void>;
} {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    userId ? `user-roles-${userId}` : null,
    () => fetcher(`${API_BASE}?table=wa-user-roles&operation=list&where=${JSON.stringify({ userId })}`),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      ...swrConfig,
    }
  );
  const revalidate = () => mutate();

  const assignRole = async (roleData: Partial<WAUserRole>) => {
    const newUserRole = await postFetcher(API_BASE, {
      operation: 'create',
      table: 'wa-user-roles',
      data: roleData,
    });
    mutate([...(data || []), newUserRole]);
    return newUserRole;
  };

  const removeRole = async (id: string) => {
    await postFetcher(API_BASE, {
      operation: 'delete',
      table: 'wa-user-roles',
      where: { id },
    });
    mutate(data?.filter((ur: WAUserRole) => ur.id !== id));
  };

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    revalidate,
    assignRole,
    removeRole,
  };
}

// Companies
export function useCompanies(options?: QueryOptions, swrConfig?: SWRConfiguration): UseQueryResult<WACompany[]> & {
  createCompany: (companyData: Partial<WACompany>) => Promise<WACompany>;
  updateCompany: (id: string, companyData: Partial<WACompany>) => Promise<WACompany>;
  deleteCompany: (id: string) => Promise<void>;
} {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    options ? [`companies`, options] : 'companies',
    () => fetcher(`${API_BASE}?table=wa-companies&operation=list&${new URLSearchParams(options as unknown as Record<string, string>).toString()}`),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      ...swrConfig,
    }
  );
  const revalidate = () => mutate();

  const createCompany = async (companyData: Partial<WACompany>) => {
    const newCompany = await postFetcher(API_BASE, {
      operation: 'create',
      table: 'wa-companies',
      data: companyData,
    });
    mutate([...(data || []), newCompany]);
    return newCompany;
  };

  const updateCompany = async (id: string, companyData: Partial<WACompany>) => {
    const updatedCompany = await postFetcher(API_BASE, {
      operation: 'update',
      table: 'wa-companies',
      where: { id },
      data: companyData,
    });
    mutate(data?.map((company: WACompany) => company.id === id ? updatedCompany : company));
    return updatedCompany;
  };

  const deleteCompany = async (id: string) => {
    await postFetcher(API_BASE, {
      operation: 'delete',
      table: 'wa-companies',
      where: { id },
    });
    mutate(data?.filter((company: WACompany) => company.id !== id));
  };

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    revalidate,
    createCompany,
    updateCompany,
    deleteCompany,
  };
}

export function useCompany(id: string, swrConfig?: SWRConfiguration): UseQueryResult<WACompany> & {
  updateCompany: (companyData: Partial<WACompany>) => Promise<WACompany>;
} {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    id ? `company-${id}` : null,
    () => fetcher(`${API_BASE}?table=wa-companies&operation=read&where=${JSON.stringify({ id })}`),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      ...swrConfig,
    }
  );
  const revalidate = () => mutate();

  const updateCompany = async (companyData: Partial<WACompany>) => {
    const updatedCompany = await postFetcher(API_BASE, {
      operation: 'update',
      table: 'wa-companies',
      where: { id },
      data: companyData,
    });
    mutate(updatedCompany);
    return updatedCompany;
  };

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    revalidate,
    updateCompany,
  };
}

// Users
export function useUsers(options?: QueryOptions, swrConfig?: SWRConfiguration): UseQueryResult<WAUser[]> & {
  createUser: (userData: Partial<WAUser>) => Promise<WAUser>;
  updateUser: (id: string, userData: Partial<WAUser>) => Promise<WAUser>;
  deleteUser: (id: string) => Promise<void>;
} {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    options ? [`users`, options] : 'users',
    () => fetcher(`${API_BASE}?table=wa-users&operation=list&${new URLSearchParams(options as unknown as Record<string, string>).toString()}`),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      ...swrConfig,
    }
  );
  const revalidate = () => mutate();

  const createUser = async (userData: Partial<WAUser>) => {
    const newUser = await postFetcher(API_BASE, {
      operation: 'create',
      table: 'wa-users',
      data: userData,
    });
    mutate([...(data || []), newUser]);
    return newUser;
  };

  const updateUser = async (id: string, userData: Partial<WAUser>) => {
    const updatedUser = await postFetcher(API_BASE, {
      operation: 'update',
      table: 'wa-users',
      where: { id },
      data: userData,
    });
    mutate(data?.map((user: WAUser) => user.id === id ? updatedUser : user));
    return updatedUser;
  };

  const deleteUser = async (id: string) => {
    await postFetcher(API_BASE, {
      operation: 'delete',
      table: 'wa-users',
      where: { id },
    });
    mutate(data?.filter((user: WAUser) => user.id !== id));
  };

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    revalidate,
    createUser,
    updateUser,
    deleteUser,
  };
}

export function useUser(id: string, swrConfig?: SWRConfiguration): UseQueryResult<WAUser> & {
  updateUser: (userData: Partial<WAUser>) => Promise<WAUser>;
} {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    id ? `user-${id}` : null,
    () => fetcher(`${API_BASE}?table=wa-users&operation=read&where=${JSON.stringify({ id })}`),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      ...swrConfig,
    }
  );
  const revalidate = () => mutate();

  const updateUser = async (userData: Partial<WAUser>) => {
    const updatedUser = await postFetcher(API_BASE, {
      operation: 'update',
      table: 'wa-users',
      where: { id },
      data: userData,
    });
    mutate(updatedUser);
    return updatedUser;
  };

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    revalidate,
    updateUser,
  };
} 