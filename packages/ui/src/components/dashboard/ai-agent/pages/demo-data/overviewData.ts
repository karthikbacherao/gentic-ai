import { StatCardProps } from '../../components/StatCard';
import { AgentCardProps } from '../../components/AgentCard';

export const overviewStats: StatCardProps[] = [
  {
    title: 'Total Agents',
    value: '12',
    interval: 'Last 30 days',
    trend: 'up',
    trendValue: '+15%',
    data: [8, 9, 10, 11, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12],
    color: '#1976d2',
  },
  {
    title: 'Active Conversations',
    value: '1,247',
    interval: 'Last 30 days',
    trend: 'up',
    trendValue: '+8%',
    data: [800, 850, 900, 950, 1000, 1050, 1100, 1150, 1200, 1250, 1300, 1250, 1200, 1150, 1100, 1050, 1000, 950, 900, 850, 800, 750, 700, 650, 600, 550, 500, 450, 400, 350],
    color: '#2e7d32',
  },
  {
    title: 'Avg. Response Time',
    value: '2.3s',
    interval: 'Last 30 days',
    trend: 'down',
    trendValue: '-12%',
    data: [3.5, 3.4, 3.3, 3.2, 3.1, 3.0, 2.9, 2.8, 2.7, 2.6, 2.5, 2.4, 2.3, 2.2, 2.1, 2.0, 1.9, 1.8, 1.7, 1.6, 1.5, 1.4, 1.3, 1.2, 1.1, 1.0, 0.9, 0.8, 0.7, 0.6],
    color: '#ed6c02',
  },
  {
    title: 'Customer Satisfaction',
    value: '94.2%',
    interval: 'Last 30 days',
    trend: 'up',
    trendValue: '+3%',
    data: [90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 99, 98, 97, 96, 95, 94, 93, 92, 91, 90, 89, 88, 87, 86, 85, 84, 83, 82, 81],
    color: '#9c27b0',
  },
];

export const recentAgents: AgentCardProps[] = [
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
];

export const quickActions = [
  {
    title: 'Create New Agent',
    description: 'Start building a new website agent',
    icon: '🤖',
    action: 'create-agent',
  },
  {
    title: 'Upload Documents',
    description: 'Add knowledge sources to your agents',
    icon: '📄',
    action: 'upload-documents',
  },
  {
    title: 'View Analytics',
    description: 'Check performance and insights',
    icon: '📊',
    action: 'analytics',
  },
  {
    title: 'Manage Integrations',
    description: 'Connect with your existing tools',
    icon: '🔗',
    action: 'integrations',
  },
];

export const recentActivity = [
  {
    id: '1',
    type: 'agent_created',
    title: 'New agent created',
    description: 'Customer Support Bot was created',
    timestamp: '2 hours ago',
    user: 'John Doe',
  },
  {
    id: '2',
    type: 'conversation_started',
    title: 'High volume conversation',
    description: 'Lead Qualification Agent handled 50+ conversations',
    timestamp: '4 hours ago',
    user: 'System',
  },
  {
    id: '3',
    type: 'knowledge_updated',
    title: 'Knowledge base updated',
    description: 'FAQ documents were added to Customer Support Bot',
    timestamp: '6 hours ago',
    user: 'Jane Smith',
  },
  {
    id: '4',
    type: 'integration_connected',
    title: 'CRM integration connected',
    description: 'Salesforce integration was successfully connected',
    timestamp: '1 day ago',
    user: 'John Doe',
  },
]; 