// Templates page data access functions
// Usage: import { getTemplates, getTemplateCategories, getTemplateStats } from '@/lib/db/templates'

import { cache } from 'react';
import { waAgents } from './operations';
import type { WAAgent } from './types';

// Cache the templates for better performance
export const getTemplates = cache(async () => {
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
      isCustom: agent.status === 'draft', // Draft agents are considered custom
      createdBy: (agent as any).userId || '',
      createdAt: agent.createdAt ? new Date(agent.createdAt).toISOString() : new Date().toISOString(),
      usageCount: getUsageCount(agent), // Mock usage count for now
      // Add database-specific fields
      type: agent.type,
      status: agent.status,
      configuration: agent.configuration,
      knowledgeSourceIds: agent.knowledgeSourceIds,
      workflowIds: agent.workflowIds
    }));

    return templates;
  } catch (error) {
    console.error('Error fetching templates:', error);
    // Return fallback data if database fails
    return [];
  }
});

// Get template categories for filtering
export const getTemplateCategories = cache(async () => {
  try {
    const templates = await getTemplates();
    const categories = ['All Categories'];
    
    // Extract unique categories from templates
    templates.forEach(template => {
      if (!categories.includes(template.category)) {
        categories.push(template.category);
      }
    });
    
    // Add default categories if no templates exist
    if (categories.length === 1) {
      categories.push(
        'Customer Support',
        'Sales & Lead Generation',
        'HR & Recruitment',
        'E-commerce',
        'Healthcare',
        'Education'
      );
    }
    
    return categories;
  } catch (error) {
    console.error('Error getting template categories:', error);
    return [
      'All Categories',
      'Customer Support',
      'Sales & Lead Generation',
      'HR & Recruitment',
      'E-commerce',
      'Healthcare',
      'Education'
    ];
  }
});

// Get template statistics
export const getTemplateStats = cache(async () => {
  try {
    const templates = await getTemplates();
    
    if (templates.length === 0) {
      return {
        totalTemplates: 0,
        customTemplates: 0,
        mostUsedTemplate: { name: 'No templates', usageCount: 0 },
        averageUsage: 0
      };
    }
    
    const totalTemplates = templates.length;
    const customTemplates = templates.filter(t => t.isCustom).length;
    const mostUsedTemplate = templates.reduce((max, t) => (t.usageCount || 0) > (max.usageCount || 0) ? t : max);
    const averageUsage = Math.round(templates.reduce((sum, t) => sum + (t.usageCount || 0), 0) / templates.length);
    
    return {
      totalTemplates,
      customTemplates,
      mostUsedTemplate,
      averageUsage
    };
  } catch (error) {
    console.error('Error getting template stats:', error);
    return {
      totalTemplates: 0,
      customTemplates: 0,
      mostUsedTemplate: { name: 'No templates', usageCount: 0 },
      averageUsage: 0
    };
  }
});

// Helper functions to map database data to UI format

function mapAgentTypeToCategory(type: string): string {
  const typeMap: Record<string, string> = {
    'customer-support': 'Customer Support',
    'lead-generation': 'Sales & Lead Generation',
    'hr-assistant': 'HR & Recruitment',
    'sales-agent': 'Sales & Lead Generation',
    'technical-support': 'Customer Support',
    'appointment-scheduler': 'Healthcare',
    'ecommerce-assistant': 'E-commerce',
    'education-assistant': 'Education'
  };
  return typeMap[type] || 'Custom';
}

function getAgentIcon(type: string): string {
  const iconMap: Record<string, string> = {
    'customer-support': 'support',
    'lead-generation': 'sales',
    'hr-assistant': 'hr',
    'sales-agent': 'sales',
    'technical-support': 'support',
    'appointment-scheduler': 'health',
    'ecommerce-assistant': 'shopping',
    'education-assistant': 'school'
  };
  return iconMap[type] || 'support';
}

function getAgentFeatures(type: string): string[] {
  const featureMap: Record<string, string[]> = {
    'customer-support': [
      'FAQ handling',
      'Ticket creation',
      'Basic routing',
      'Multi-language support',
      'CRM integration'
    ],
    'lead-generation': [
      'Lead scoring',
      'BANT qualification',
      'CRM integration',
      'Follow-up scheduling',
      'Lead analytics'
    ],
    'hr-assistant': [
      'Policy information',
      'Leave request processing',
      'Employee onboarding',
      'Benefits information',
      'Compliance guidelines'
    ],
    'sales-agent': [
      'Product information',
      'Pricing queries',
      'Demo scheduling',
      'Quote generation',
      'Sales analytics'
    ],
    'technical-support': [
      'Technical troubleshooting',
      'Error resolution',
      'Documentation access',
      'Remote support',
      'Issue tracking'
    ],
    'appointment-scheduler': [
      'Calendar integration',
      'Availability checking',
      'Booking confirmation',
      'Reminder system',
      'Rescheduling'
    ],
    'ecommerce-assistant': [
      'Product recommendations',
      'Order tracking',
      'Payment assistance',
      'Returns processing',
      'Inventory checking'
    ],
    'education-assistant': [
      'Course information',
      'Enrollment assistance',
      'Academic advising',
      'Resource access',
      'Progress tracking'
    ]
  };
  return featureMap[type] || ['Custom Features'];
}

function getSetupTime(type: string): string {
  const timeMap: Record<string, string> = {
    'customer-support': '15 minutes',
    'lead-generation': '30 minutes',
    'hr-assistant': '25 minutes',
    'sales-agent': '30 minutes',
    'technical-support': '35 minutes',
    'appointment-scheduler': '20 minutes',
    'ecommerce-assistant': '25 minutes',
    'education-assistant': '30 minutes'
  };
  return timeMap[type] || '30 minutes';
}

function getUseCases(type: string): string[] {
  const useCaseMap: Record<string, string[]> = {
    'customer-support': [
      'Small businesses',
      'Startups',
      'Basic support needs',
      'Medium businesses',
      'Multi-language support'
    ],
    'lead-generation': [
      'B2B companies',
      'Sales teams',
      'Lead generation',
      'Real estate',
      'Consulting services'
    ],
    'hr-assistant': [
      'Corporate HR support',
      'Employee self-service',
      'Policy communication',
      'Benefits administration',
      'Compliance management'
    ],
    'sales-agent': [
      'B2B sales support',
      'E-commerce sales',
      'Service sales',
      'Product demos',
      'Quote generation'
    ],
    'technical-support': [
      'Software support',
      'Hardware support',
      'IT help desk',
      'Technical documentation',
      'Remote assistance'
    ],
    'appointment-scheduler': [
      'Healthcare appointments',
      'Consulting services',
      'Beauty services',
      'Legal consultations',
      'Financial planning'
    ],
    'ecommerce-assistant': [
      'Online stores',
      'Product assistance',
      'Customer service',
      'Order management',
      'Inventory support'
    ],
    'education-assistant': [
      'Universities',
      'Training centers',
      'Online courses',
      'Student support',
      'Academic advising'
    ]
  };
  return useCaseMap[type] || ['Custom use cases'];
}

function getUsageCount(agent: WAAgent): number {
  // Mock usage count based on agent type and status
  // In a real implementation, this would come from analytics data
  const baseCounts: Record<string, number> = {
    'customer-support': 1250,
    'lead-generation': 890,
    'hr-assistant': 450,
    'sales-agent': 750,
    'technical-support': 680,
    'appointment-scheduler': 320,
    'ecommerce-assistant': 520,
    'education-assistant': 280
  };
  
  const baseCount = baseCounts[agent.type] || 100;
  const statusMultiplier = agent.status === 'active' ? 1 : 0.3;
  
  return Math.round(baseCount * statusMultiplier);
}
