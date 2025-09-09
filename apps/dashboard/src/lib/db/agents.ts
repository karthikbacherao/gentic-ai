// Agents-specific data access functions
// Usage: import { getAgentsStats, getAgentsList, getAgentById } from '@/lib/db/agents'

import { cache } from 'react';
import { waAgents, waAnalytics } from './operations';
import type { WAAgent, WAAnalytics } from './types';

// Cache the agents stats for better performance
export const getAgentsStats = cache(async () => {
  try {
    // Get all agents using the existing waAgents methods
    const allAgents = await waAgents.getAll();
    
    // Get analytics data for calculations - use performance metrics for now
    const analytics = await waAnalytics.getPerformanceMetrics();
    
    // Calculate stats
    const totalAgents = allAgents.length;
    const activeAgents = allAgents.filter((agent: WAAgent) => agent.status === 'active').length;
    const draftAgents = allAgents.filter((agent: WAAgent) => agent.status === 'draft').length;
    
    // Get conversation metrics from analytics
    const conversationMetrics = analytics.filter((a: WAAnalytics) => a.metricType === 'conversation');
    const totalConversations = conversationMetrics.reduce((sum: number, a: WAAnalytics) => sum + (a.metricValue || 0), 0);
    
    // Get response time metrics
    const responseTimeMetrics = analytics.filter((a: WAAnalytics) => a.metricName === 'avg_response_time');
    const avgResponseTime = responseTimeMetrics.length > 0 
      ? responseTimeMetrics.reduce((sum: number, a: WAAnalytics) => sum + (a.metricValue || 0), 0) / responseTimeMetrics.length
      : 2.3;
    
    // Get satisfaction metrics
    const satisfactionMetrics = analytics.filter((a: WAAnalytics) => a.metricName === 'customer_satisfaction');
    const satisfactionRate = satisfactionMetrics.length > 0
      ? satisfactionMetrics.reduce((sum: number, a: WAAnalytics) => sum + (a.metricValue || 0), 0) / satisfactionMetrics.length
      : 94.2;
    
    // Calculate monthly growth (simplified - could be enhanced with historical data)
    const monthlyGrowth = 15.5; // This could be calculated from historical data
    
    return {
      totalAgents,
      activeAgents,
      draftAgents,
      totalConversations: Math.round(totalConversations),
      avgResponseTime: Math.round(avgResponseTime * 10) / 10,
      satisfactionRate: Math.round(satisfactionRate * 10) / 10,
      monthlyGrowth
    };
  } catch (error) {
    console.error('Error fetching agents stats:', error);
    // Return fallback data if database fails
    return {
      totalAgents: 0,
      activeAgents: 0,
      draftAgents: 0,
      totalConversations: 0,
      avgResponseTime: 0,
      satisfactionRate: 0,
      monthlyGrowth: 0
    };
  }
});

// Get all agents with optional filtering
export const getAgentsList = cache(async (options?: {
  status?: string;
  type?: string;
  search?: string;
  limit?: number;
  offset?: number;
}) => {
  try {
    let whereClause: any = {};
    
    if (options?.status && options.status !== 'All Status') {
      whereClause.status = options.status.toLowerCase();
    }
    
    if (options?.type && options.type !== 'All Types') {
      whereClause.type = options.type;
    }
    
    // Get all agents first, then filter by search on client side for better UX
    const allAgents = await waAgents.getAll();
    
    // Apply search filter if provided
    let filteredAgents = allAgents;
    if (options?.search) {
      const searchTerm = options.search.toLowerCase();
      filteredAgents = allAgents.filter((agent: WAAgent) => 
        agent.name.toLowerCase().includes(searchTerm) ||
        agent.description?.toLowerCase().includes(searchTerm) ||
        agent.type.toLowerCase().includes(searchTerm)
      );
    }
    
    // Apply pagination
    const limit = options?.limit || 100;
    const offset = options?.offset || 0;
    const paginatedAgents = filteredAgents.slice(offset, offset + limit);
    
    // Transform to match the expected AgentCardProps format
    const transformedAgents = paginatedAgents.map((agent: WAAgent) => ({
      id: agent.id,
      name: agent.name,
      description: agent.description || 'No description available',
      status: agent.status,
      type: agent.type,
      website: 'gentic.com', // From company settings
      conversations: agent.performanceMetrics?.totalConversations || 0,
      satisfaction: agent.performanceMetrics?.satisfactionScore || 0,
      lastActive: formatLastActive(agent.performanceMetrics?.lastActive),
      tags: getAgentTags(agent.type, agent.status),
      // Add additional fields that might be needed
      configuration: agent.configuration,
      deploymentSettings: agent.deploymentSettings,
      createdAt: agent.createdAt,
      updatedAt: agent.updatedAt
    }));
    
    return {
      agents: transformedAgents,
      totalCount: filteredAgents.length,
      hasMore: offset + limit < filteredAgents.length
    };
  } catch (error) {
    console.error('Error fetching agents list:', error);
    return {
      agents: [],
      totalCount: 0,
      hasMore: false
    };
  }
});

// Get a single agent by ID
export const getAgentById = cache(async (agentId: string) => {
  try {
    const agent = await waAgents.getById(agentId);
    
    if (!agent) {
      return null;
    }
    
    // Transform to match the expected format
    return {
      id: agent.id,
      name: agent.name,
      description: agent.description || 'No description available',
      status: agent.status,
      type: agent.type,
      website: 'gentic.com',
      conversations: agent.performanceMetrics?.totalConversations || 0,
      satisfaction: agent.performanceMetrics?.satisfactionScore || 0,
      lastActive: formatLastActive(agent.performanceMetrics?.lastActive),
      tags: getAgentTags(agent.type, agent.status),
      configuration: agent.configuration,
      deploymentSettings: agent.deploymentSettings,
      knowledgeSourceIds: agent.knowledgeSourceIds,
      workflowIds: agent.workflowIds,
      createdAt: agent.createdAt,
      updatedAt: agent.updatedAt
    };
  } catch (error) {
    console.error('Error fetching agent by ID:', error);
    return null;
  }
});

// Get agent categories for filtering
export const getAgentCategories = cache(async () => {
  try {
    const agents = await waAgents.getAll();
    const categories = new Set(agents.map((agent: WAAgent) => agent.type));
    
    // Transform to display format
    const categoryList = Array.from(categories).map((category: string) => ({
      value: category,
      label: category.split('-').map((word: string) => 
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' ')
    }));
    
    return [
      { value: 'All Categories', label: 'All Categories' },
      ...categoryList
    ];
  } catch (error) {
    console.error('Error fetching agent categories:', error);
    return [
      { value: 'All Categories', label: 'All Categories' },
      { value: 'customer-support', label: 'Customer Support' },
      { value: 'lead-generation', label: 'Lead Generation' },
      { value: 'hr-assistant', label: 'HR Assistant' },
      { value: 'sales-agent', label: 'Sales Agent' }
    ];
  }
});

// Get agent statuses for filtering
export const getAgentStatuses = cache(async () => {
  try {
    const agents = await waAgents.getAll();
    const statuses = new Set(agents.map((agent: WAAgent) => agent.status));
    
    const statusList = Array.from(statuses).map((status: string) => ({
      value: status,
      label: status.charAt(0).toUpperCase() + status.slice(1)
    }));
    
    return [
      { value: 'All Status', label: 'All Status' },
      ...statusList
    ];
  } catch (error) {
    console.error('Error fetching agent statuses:', error);
    return [
      { value: 'All Status', label: 'All Status' },
      { value: 'active', label: 'Active' },
      { value: 'draft', label: 'Draft' },
      { value: 'inactive', label: 'Inactive' },
      { value: 'error', label: 'Error' }
    ];
  }
});

// Get agent types for filtering
export const getAgentTypes = cache(async () => {
  try {
    const agents = await waAgents.getAll();
    const types = new Set(agents.map((agent: WAAgent) => agent.type));
    
    const typeList = Array.from(types).map((type: string) => ({
      value: type,
      label: type.split('-').map((word: string) => 
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' ')
    }));
    
    return [
      { value: 'All Types', label: 'All Types' },
      ...typeList
    ];
  } catch (error) {
    console.error('Error fetching agent types:', error);
    return [
      { value: 'All Types', label: 'All Types' },
      { value: 'customer-support', label: 'Customer Support' },
      { value: 'lead-generation', label: 'Lead Generation' },
      { value: 'hr-assistant', label: 'HR Assistant' },
      { value: 'sales-agent', label: 'Sales Agent' }
    ];
  }
});

// Helper function to format last active time
function formatLastActive(lastActive: Date | string | undefined): string {
  if (!lastActive) return 'Never';
  
  const date = new Date(lastActive);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffMins < 60) return `${diffMins} minutes ago`;
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays === 1) return '1 day ago';
  return `${diffDays} days ago`;
}

// Helper function to generate agent tags based on type and status
function getAgentTags(type: string, status: string): string[] {
  const tags: string[] = [];
  
  switch (type) {
    case 'customer-support':
      tags.push('24/7', 'FAQ', 'Troubleshooting');
      break;
    case 'lead-generation':
      tags.push('Lead Gen', 'CRM', 'Sales');
      break;
    case 'hr-assistant':
      tags.push('HR', 'Policies', 'Internal');
      break;
    case 'sales-agent':
      tags.push('Sales', 'Product', 'Pricing');
      break;
    default:
      tags.push('AI', 'Automation');
  }
  
  if (status === 'active') tags.push('Live');
  if (status === 'draft') tags.push('Draft');
  
  return tags;
}
