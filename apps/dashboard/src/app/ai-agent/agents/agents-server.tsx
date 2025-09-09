// Server-side component for Agents page
// This component fetches data on the server and passes it to the client component

import React from 'react';
import { 
  getAgentsStats, 
  getAgentsList, 
  getAgentCategories, 
  getAgentStatuses, 
  getAgentTypes 
} from '@/lib/db';
import AgentsClient from './agents-client';

export default async function AgentsServer() {
  try {
    // Fetch all data in parallel for better performance
    const [stats, agentsData, categories, statuses, types] = await Promise.all([
      getAgentsStats(),
      getAgentsList(),
      getAgentCategories(),
      getAgentStatuses(),
      getAgentTypes()
    ]);

    // Transform data to match the expected format
    const transformedData = {
      stats: {
        totalAgents: stats.totalAgents,
        activeAgents: stats.activeAgents,
        draftAgents: stats.draftAgents,
        totalConversations: stats.totalConversations,
        avgResponseTime: stats.avgResponseTime,
        satisfactionRate: stats.satisfactionRate,
        monthlyGrowth: stats.monthlyGrowth
      },
      agents: agentsData.agents,
      totalCount: agentsData.totalCount,
      hasMore: agentsData.hasMore,
      categories: categories.map(c => c.value),
      statuses: statuses.map(s => s.value),
      types: types.map(t => t.value)
    };

    return <AgentsClient data={transformedData} />;
  } catch (error) {
    console.error('Error fetching agents data:', error);
    
    return (
      <div>
        <h1>Error Loading Agents Data</h1>
        <p>Error: {error instanceof Error ? error.message : 'Unknown error'}</p>
      </div>
    );
  }
}
