// Create Agent page data access functions
// Usage: import { getAgentTemplates, getKnowledgeSources, getWorkflows, createAgent } from '@/lib/db/createAgent'

import { cache } from 'react';
import { waAgents, waKnowledgeSources, waWorkflows } from './operations';
import type { WAAgent, WAKnowledgeSource, WAWorkflow } from './types';

// Cache the agent templates for better performance
export const getAgentTemplates = cache(async () => {
  try {
    // Get all agents to use as templates
    const allAgents = await waAgents.getAll();
    
    // Transform database agents into template format
    const templates = allAgents.map((agent: WAAgent) => ({
      id: agent.id,
      name: agent.name,
      description: agent.description || '',
      category: mapAgentTypeToCategory(agent.type),
      icon: getAgentIcon(agent.type),
      features: getAgentFeatures(agent.type),
      estimatedSetupTime: getSetupTime(agent.type),
      useCases: getUseCases(agent.type),
      // Add database-specific fields
      type: agent.type,
      status: agent.status,
      configuration: agent.configuration,
      knowledgeSourceIds: agent.knowledgeSourceIds,
      workflowIds: agent.workflowIds
    }));

    return templates;
  } catch (error) {
    console.error('Error fetching agent templates:', error);
    // Return fallback data if database fails
    return [];
  }
});

// Get knowledge sources for agent configuration
export const getKnowledgeSources = cache(async () => {
  try {
    const knowledgeSources = await waKnowledgeSources.getAll();
    
    return knowledgeSources.map((ks: WAKnowledgeSource) => ({
      id: ks.id,
      name: ks.name,
      type: ks.type,
      status: ks.status,
      source: ks.source,
      metadata: ks.metadata,
      indexing: ks.indexing,
      accessControl: ks.accessControl
    }));
  } catch (error) {
    console.error('Error fetching knowledge sources:', error);
    return [];
  }
});

// Get workflows for agent configuration
export const getWorkflows = cache(async () => {
  try {
    const workflows = await waWorkflows.getAll();
    
    return workflows.map((wf: WAWorkflow) => ({
      id: wf.id,
      name: wf.name,
      description: wf.description,
      type: wf.type,
      status: wf.status,
      triggers: wf.triggers,
      steps: wf.steps,
      conditions: wf.conditions,
      actions: wf.actions,
      metadata: wf.metadata
    }));
  } catch (error) {
    console.error('Error fetching workflows:', error);
    return [];
  }
});

// Create a new agent
export const createAgent = async (agentData: {
  name: string;
  description: string;
  type: 'customer-support' | 'lead-generation' | 'hr-assistant' | 'sales-agent' | 'technical-support' | 'appointment-scheduler' | 'custom';
  configuration: any;
  knowledgeSourceIds: string[];
  workflowIds: string[];
  deploymentSettings?: any;
}) => {
  try {
    // Create the agent using the database service
    const newAgent = await waAgents.create({
      ...agentData,
      status: 'draft', // Start as draft
      performanceMetrics: {
        totalConversations: 0,
        averageResponseTime: 0,
        satisfactionScore: 0,
        lastActive: new Date()
      },
      deploymentSettings: agentData.deploymentSettings || {
        embedCode: '',
        hostedUrl: '',
        isPublic: false,
        allowedDomains: []
      }
    });

    return {
      success: true,
      data: newAgent,
      message: 'Agent created successfully'
    };
  } catch (error) {
    console.error('Error creating agent:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create agent'
    };
  }
};

// Helper functions to map database data to UI format

function mapAgentTypeToCategory(type: string): string {
  const typeMap: Record<string, string> = {
    'customer-support': 'Customer Service',
    'lead-generation': 'Sales & Marketing',
    'hr-assistant': 'Internal Tools',
    'sales-agent': 'Sales & Marketing',
    'technical-support': 'Customer Service',
    'appointment-scheduler': 'Booking & Scheduling'
  };
  return typeMap[type] || 'Custom';
}

function getAgentIcon(type: string): string {
  const iconMap: Record<string, string> = {
    'customer-support': '🤖',
    'lead-generation': '🎯',
    'hr-assistant': '👥',
    'sales-agent': '💰',
    'technical-support': '🔧',
    'appointment-scheduler': '📅'
  };
  return iconMap[type] || '🤖';
}

function getAgentFeatures(type: string): string[] {
  const featureMap: Record<string, string[]> = {
    'customer-support': [
      '24/7 Availability',
      'FAQ Integration',
      'Ticket Escalation',
      'Multi-language Support',
      'Knowledge Base Integration'
    ],
    'lead-generation': [
      'Lead Scoring',
      'CRM Integration',
      'Qualification Questions',
      'Sales Team Routing',
      'Lead Analytics'
    ],
    'hr-assistant': [
      'Policy Information',
      'Leave Request Processing',
      'Employee Onboarding',
      'Benefits Information',
      'Compliance Guidelines'
    ],
    'sales-agent': [
      'Product Information',
      'Pricing Queries',
      'Demo Scheduling',
      'Quote Generation',
      'Sales Analytics'
    ],
    'technical-support': [
      'Technical Troubleshooting',
      'Error Resolution',
      'Documentation Access',
      'Remote Support',
      'Issue Tracking'
    ],
    'appointment-scheduler': [
      'Calendar Integration',
      'Availability Checking',
      'Booking Confirmation',
      'Reminder System',
      'Rescheduling'
    ]
  };
  return featureMap[type] || ['Custom Features'];
}

function getSetupTime(type: string): string {
  const timeMap: Record<string, string> = {
    'customer-support': '15 minutes',
    'lead-generation': '20 minutes',
    'hr-assistant': '25 minutes',
    'sales-agent': '30 minutes',
    'technical-support': '35 minutes',
    'appointment-scheduler': '20 minutes'
  };
  return timeMap[type] || '30 minutes';
}

function getUseCases(type: string): string[] {
  const useCaseMap: Record<string, string[]> = {
    'customer-support': [
      'E-commerce customer support',
      'SaaS product support',
      'Service industry support'
    ],
    'lead-generation': [
      'B2B lead generation',
      'Real estate lead qualification',
      'Consulting services'
    ],
    'hr-assistant': [
      'Corporate HR support',
      'Employee self-service',
      'Policy communication'
    ],
    'sales-agent': [
      'B2B sales support',
      'E-commerce sales',
      'Service sales'
    ],
    'technical-support': [
      'Software support',
      'Hardware support',
      'IT help desk'
    ],
    'appointment-scheduler': [
      'Healthcare appointments',
      'Consulting services',
      'Beauty services'
    ]
  };
  return useCaseMap[type] || ['Custom use cases'];
}

// Get agent categories for filtering
export const getAgentCategories = cache(async () => {
  try {
    const templates = await getAgentTemplates();
    const categories = ['All Categories'];
    
    // Extract unique categories from templates
    templates.forEach(template => {
      if (!categories.includes(template.category)) {
        categories.push(template.category);
      }
    });
    
    return categories;
  } catch (error) {
    console.error('Error getting agent categories:', error);
    return ['All Categories', 'Customer Service', 'Sales & Marketing', 'Internal Tools', 'Booking & Scheduling', 'Technical Support'];
  }
});

// Get agent types for filtering
export const getAgentTypes = cache(async () => {
  try {
    const templates = await getAgentTemplates();
    const types = ['All Types'];
    
    // Extract unique types from templates
    templates.forEach(template => {
      if (!types.includes(template.type)) {
        types.push(template.type);
      }
    });
    
    return types;
  } catch (error) {
    console.error('Error getting agent types:', error);
    return ['All Types', 'customer-support', 'lead-generation', 'hr-assistant', 'sales-agent'];
  }
});
