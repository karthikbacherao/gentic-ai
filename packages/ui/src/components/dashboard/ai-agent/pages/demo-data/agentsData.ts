import { AgentCardProps } from '../../components/AgentCard';

export interface AgentTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  features: string[];
  estimatedSetupTime: string;
  useCases: string[];
}

export interface AgentStats {
  totalAgents: number;
  activeAgents: number;
  draftAgents: number;
  totalConversations: number;
  avgResponseTime: number;
  satisfactionRate: number;
  monthlyGrowth: number;
}

export const agentStats: AgentStats = {
  totalAgents: 12,
  activeAgents: 8,
  draftAgents: 4,
  totalConversations: 1247,
  avgResponseTime: 2.3,
  satisfactionRate: 94.2,
  monthlyGrowth: 15.5,
};

export const allAgents: AgentCardProps[] = [
  {
    id: 'agent-1',
    name: 'Customer Support Bot',
    description: 'Handles common customer inquiries and support requests with 24/7 availability.',
    status: 'active',
    type: 'customer-support',
    website: 'example.com',
    conversations: 1247,
    satisfaction: 94,
    lastActive: '2 minutes ago',
    tags: ['24/7', 'FAQ', 'Troubleshooting'],
  },
  {
    id: 'agent-2',
    name: 'Lead Qualification Agent',
    description: 'Automatically qualifies leads and routes high-intent prospects to sales team.',
    status: 'active',
    type: 'lead-generation',
    website: 'example.com',
    conversations: 856,
    satisfaction: 91,
    lastActive: '5 minutes ago',
    tags: ['Lead Gen', 'CRM', 'Sales'],
  },
  {
    id: 'agent-3',
    name: 'HR Assistant',
    description: 'Helps employees with HR-related questions and policy information.',
    status: 'draft',
    type: 'hr-assistant',
    website: 'example.com',
    conversations: 0,
    satisfaction: 0,
    lastActive: 'Never',
    tags: ['HR', 'Policies', 'Internal'],
  },
  {
    id: 'agent-4',
    name: 'Sales Agent',
    description: 'Assists with product inquiries and helps close sales opportunities.',
    status: 'active',
    type: 'sales-agent',
    website: 'example.com',
    conversations: 623,
    satisfaction: 89,
    lastActive: '1 hour ago',
    tags: ['Sales', 'Product', 'Pricing'],
  },
  {
    id: 'agent-5',
    name: 'Technical Support Bot',
    description: 'Provides technical assistance and troubleshooting for software products.',
    status: 'active',
    type: 'customer-support',
    website: 'example.com',
    conversations: 445,
    satisfaction: 87,
    lastActive: '30 minutes ago',
    tags: ['Technical', 'Troubleshooting', 'Software'],
  },
  {
    id: 'agent-6',
    name: 'Product Recommendation Agent',
    description: 'Suggests products based on user preferences and browsing history.',
    status: 'active',
    type: 'sales-agent',
    website: 'example.com',
    conversations: 332,
    satisfaction: 92,
    lastActive: '2 hours ago',
    tags: ['Recommendations', 'Personalization', 'E-commerce'],
  },
  {
    id: 'agent-7',
    name: 'FAQ Bot',
    description: 'Answers frequently asked questions about company policies and services.',
    status: 'draft',
    type: 'customer-support',
    website: 'example.com',
    conversations: 0,
    satisfaction: 0,
    lastActive: 'Never',
    tags: ['FAQ', 'Policies', 'Information'],
  },
  {
    id: 'agent-8',
    name: 'Appointment Scheduler',
    description: 'Helps users book appointments and manage their schedules.',
    status: 'active',
    type: 'sales-agent',
    website: 'example.com',
    conversations: 278,
    satisfaction: 96,
    lastActive: '45 minutes ago',
    tags: ['Scheduling', 'Appointments', 'Calendar'],
  },
];

export const agentTemplates: AgentTemplate[] = [
  {
    id: 'template-1',
    name: 'Customer Support Bot',
    description: 'Handle customer inquiries and provide 24/7 support',
    category: 'Customer Service',
    icon: '🤖',
    features: [
      '24/7 Availability',
      'FAQ Integration',
      'Ticket Escalation',
      'Multi-language Support',
      'Knowledge Base Integration'
    ],
    estimatedSetupTime: '15 minutes',
    useCases: [
      'E-commerce customer support',
      'SaaS product support',
      'Service industry support'
    ],
  },
  {
    id: 'template-2',
    name: 'Lead Qualification Agent',
    description: 'Qualify leads and route high-intent prospects to sales',
    category: 'Sales & Marketing',
    icon: '🎯',
    features: [
      'Lead Scoring',
      'CRM Integration',
      'Qualification Questions',
      'Sales Team Routing',
      'Lead Analytics'
    ],
    estimatedSetupTime: '20 minutes',
    useCases: [
      'B2B lead generation',
      'Real estate lead qualification',
      'Consulting services'
    ],
  },
  {
    id: 'template-3',
    name: 'HR Assistant',
    description: 'Help employees with HR policies and procedures',
    category: 'Internal Tools',
    icon: '👥',
    features: [
      'Policy Information',
      'Leave Request Processing',
      'Employee Onboarding',
      'Benefits Information',
      'Compliance Guidelines'
    ],
    estimatedSetupTime: '25 minutes',
    useCases: [
      'Corporate HR support',
      'Employee self-service',
      'Policy communication'
    ],
  },
  {
    id: 'template-4',
    name: 'Sales Agent',
    description: 'Assist with product inquiries and sales processes',
    category: 'Sales & Marketing',
    icon: '💰',
    features: [
      'Product Information',
      'Pricing Queries',
      'Demo Scheduling',
      'Quote Generation',
      'Sales Analytics'
    ],
    estimatedSetupTime: '30 minutes',
    useCases: [
      'B2B sales support',
      'E-commerce sales',
      'Service sales'
    ],
  },
  {
    id: 'template-5',
    name: 'Technical Support Bot',
    description: 'Provide technical assistance and troubleshooting',
    category: 'Customer Service',
    icon: '🔧',
    features: [
      'Technical Troubleshooting',
      'Error Resolution',
      'Documentation Access',
      'Remote Support',
      'Issue Tracking'
    ],
    estimatedSetupTime: '35 minutes',
    useCases: [
      'Software support',
      'Hardware support',
      'IT help desk'
    ],
  },
  {
    id: 'template-6',
    name: 'Appointment Scheduler',
    description: 'Help users book and manage appointments',
    category: 'Booking & Scheduling',
    icon: '📅',
    features: [
      'Calendar Integration',
      'Availability Checking',
      'Booking Confirmation',
      'Reminder System',
      'Rescheduling'
    ],
    estimatedSetupTime: '20 minutes',
    useCases: [
      'Healthcare appointments',
      'Consulting services',
      'Beauty services'
    ],
  },
];

export const agentCategories = [
  'All Categories',
  'Customer Service',
  'Sales & Marketing',
  'Internal Tools',
  'Booking & Scheduling',
  'Technical Support',
];

export const agentStatuses = [
  'All Status',
  'Active',
  'Draft',
  'Inactive',
  'Error',
];

export const agentTypes = [
  'All Types',
  'customer-support',
  'lead-generation',
  'hr-assistant',
  'sales-agent',
]; 