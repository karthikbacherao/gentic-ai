export interface Workflow {
  id: string;
  name: string;
  description: string;
  type: string;
  status: 'Active' | 'Draft' | 'Paused' | 'Archived';
  nodeCount: number;
  executionCount?: number;
  successRate: number;
  lastUpdated: string;
  createdBy: string;
  createdAt: string;
  tags: string[];
  complexity: 'Simple' | 'Medium' | 'Complex';
  estimatedSetupTime: string;
  features: string[];
}

export const workflowData: Workflow[] = [
  {
    id: 'wf-001',
    name: 'Lead Qualification Flow',
    description: 'Automatically qualifies leads based on conversation patterns, company size, and budget indicators',
    type: 'Lead Qualification',
    status: 'Active',
    nodeCount: 8,
    executionCount: 1250,
    successRate: 87,
    lastUpdated: '2024-01-15T10:30:00Z',
    createdBy: 'John Smith',
    createdAt: '2024-01-10T09:00:00Z',
    tags: ['sales', 'automation', 'lead-gen'],
    complexity: 'Medium',
    estimatedSetupTime: '2-3 hours',
    features: ['Intent Detection', 'Company Size Analysis', 'Budget Qualification', 'CRM Integration'],
  },
  {
    id: 'wf-002',
    name: 'Customer Support Escalation',
    description: 'Handles common support queries and escalates complex issues to human agents',
    type: 'Customer Support',
    status: 'Active',
    nodeCount: 12,
    executionCount: 890,
    successRate: 92,
    lastUpdated: '2024-01-14T16:45:00Z',
    createdBy: 'Sarah Johnson',
    createdAt: '2024-01-08T14:30:00Z',
    tags: ['support', 'escalation', 'automation'],
    complexity: 'Complex',
    estimatedSetupTime: '4-5 hours',
    features: ['FAQ Matching', 'Sentiment Analysis', 'Human Handoff', 'Ticket Creation'],
  },
  {
    id: 'wf-003',
    name: 'Appointment Booking Assistant',
    description: 'Guides users through booking appointments with calendar integration',
    type: 'Appointment Booking',
    status: 'Draft',
    nodeCount: 6,
    executionCount: 0,
    successRate: 0,
    lastUpdated: '2024-01-13T11:20:00Z',
    createdBy: 'Mike Chen',
    createdAt: '2024-01-12T10:15:00Z',
    tags: ['booking', 'calendar', 'scheduling'],
    complexity: 'Simple',
    estimatedSetupTime: '1-2 hours',
    features: ['Calendar Integration', 'Time Slot Selection', 'Confirmation Emails'],
  },
  {
    id: 'wf-004',
    name: 'Product Recommendation Engine',
    description: 'Provides personalized product recommendations based on user preferences',
    type: 'Product Recommendations',
    status: 'Active',
    nodeCount: 10,
    executionCount: 2100,
    successRate: 78,
    lastUpdated: '2024-01-12T09:15:00Z',
    createdBy: 'Emily Davis',
    createdAt: '2024-01-05T13:45:00Z',
    tags: ['recommendations', 'personalization', 'e-commerce'],
    complexity: 'Medium',
    estimatedSetupTime: '3-4 hours',
    features: ['User Preference Analysis', 'Product Matching', 'A/B Testing', 'Conversion Tracking'],
  },
  {
    id: 'wf-005',
    name: 'Order Status Tracker',
    description: 'Allows customers to check their order status and get shipping updates',
    type: 'Order Management',
    status: 'Paused',
    nodeCount: 5,
    executionCount: 450,
    successRate: 95,
    lastUpdated: '2024-01-11T15:30:00Z',
    createdBy: 'David Wilson',
    createdAt: '2024-01-03T16:20:00Z',
    tags: ['orders', 'tracking', 'shipping'],
    complexity: 'Simple',
    estimatedSetupTime: '1-2 hours',
    features: ['Order Lookup', 'Shipping Updates', 'Delivery Notifications'],
  },
  {
    id: 'wf-006',
    name: 'HR Onboarding Assistant',
    description: 'Guides new employees through the onboarding process with document collection',
    type: 'HR & Recruitment',
    status: 'Active',
    nodeCount: 15,
    executionCount: 320,
    successRate: 89,
    lastUpdated: '2024-01-10T12:00:00Z',
    createdBy: 'Lisa Brown',
    createdAt: '2024-01-02T11:30:00Z',
    tags: ['hr', 'onboarding', 'documentation'],
    complexity: 'Complex',
    estimatedSetupTime: '5-6 hours',
    features: ['Document Collection', 'Form Filling', 'Progress Tracking', 'HR Integration'],
  },
  {
    id: 'wf-007',
    name: 'Technical Support Bot',
    description: 'Provides technical troubleshooting for common software issues',
    type: 'Technical Support',
    status: 'Draft',
    nodeCount: 9,
    executionCount: 0,
    successRate: 0,
    lastUpdated: '2024-01-09T14:20:00Z',
    createdBy: 'Alex Thompson',
    createdAt: '2024-01-08T09:45:00Z',
    tags: ['technical', 'troubleshooting', 'support'],
    complexity: 'Medium',
    estimatedSetupTime: '3-4 hours',
    features: ['Error Code Analysis', 'Step-by-step Guides', 'Screenshot Upload', 'Remote Assistance'],
  },
  {
    id: 'wf-008',
    name: 'Survey Collection Flow',
    description: 'Collects customer feedback through interactive surveys',
    type: 'Feedback Collection',
    status: 'Active',
    nodeCount: 7,
    executionCount: 680,
    successRate: 82,
    lastUpdated: '2024-01-08T10:45:00Z',
    createdBy: 'Rachel Green',
    createdAt: '2024-01-01T15:15:00Z',
    tags: ['surveys', 'feedback', 'analytics'],
    complexity: 'Simple',
    estimatedSetupTime: '2-3 hours',
    features: ['Dynamic Questions', 'Response Analysis', 'Data Export', 'Real-time Analytics'],
  },
];

export const workflowTypes = [
  { id: 'lead-qualification', name: 'Lead Qualification', count: 1 },
  { id: 'customer-support', name: 'Customer Support', count: 2 },
  { id: 'appointment-booking', name: 'Appointment Booking', count: 1 },
  { id: 'product-recommendations', name: 'Product Recommendations', count: 1 },
  { id: 'order-management', name: 'Order Management', count: 1 },
  { id: 'hr-recruitment', name: 'HR & Recruitment', count: 1 },
  { id: 'technical-support', name: 'Technical Support', count: 1 },
  { id: 'feedback-collection', name: 'Feedback Collection', count: 1 },
];

export const workflowStatuses = [
  { id: 'active', name: 'Active', count: 4 },
  { id: 'draft', name: 'Draft', count: 2 },
  { id: 'paused', name: 'Paused', count: 1 },
  { id: 'archived', name: 'Archived', count: 0 },
];

export const workflowComplexity = [
  { id: 'simple', name: 'Simple', count: 3 },
  { id: 'medium', name: 'Medium', count: 3 },
  { id: 'complex', name: 'Complex', count: 2 },
]; 