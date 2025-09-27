// Types for Overview Dashboard
export interface KpiData {
  title: string;
  value: string;
  trend: string;
  icon?: string;
  color?: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info';
  visibleTo: string[];
}

export interface AgentStatus {
  id: string;
  name: string;
  status: 'Active' | 'Inactive' | 'Error' | 'Needs Training' | 'Positive' | 'Negative' | 'Warning' | 'Pending';
  healthMetric: number;
  lastActive: string;
  conversations: number;
  avgResponseTime: string;
  type: string;
}

export interface EscalationItem {
  id: string;
  conversationId: string;
  agentName: string;
  reason: string;
  timestamp: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignedTo?: string;
}

export interface InteractionPoint {
  date: string;
  volume: number;
  successful: number;
  escalated: number;
}

// Demo KPI Data
export const kpiData: KpiData[] = [
  {
    title: 'Containment Rate',
    value: '87.3%',
    trend: '+5.2%',
    color: 'success',
    visibleTo: ['Ops Manager', 'Supervisor'],
  },
  {
    title: 'Resolution Rate',
    value: '92.1%',
    trend: '+2.8%',
    color: 'primary',
    visibleTo: ['Ops Manager', 'Supervisor', 'Virtual Agent Manager'],
  },
  {
    title: 'CSAT',
    value: '4.6/5.0',
    trend: '+0.3',
    color: 'warning',
    visibleTo: ['Ops Manager', 'Supervisor'],
  },
  {
    title: 'Cost Savings & ROI',
    value: '$124K',
    trend: '+18.5%',
    color: 'info',
    visibleTo: ['Ops Manager'],
  },
  {
    title: 'Total Interactions',
    value: '2,847',
    trend: '+12.3%',
    color: 'secondary',
    visibleTo: ['Ops Manager', 'Supervisor', 'Virtual Agent Manager'],
  },
];

// Demo Agent Status Data
export const agentStatusData: AgentStatus[] = [
  {
    id: '1',
    name: 'Customer Support Agent Alpha',
    status: 'Active',
    healthMetric: 98,
    lastActive: '2 minutes ago',
    conversations: 12,
    avgResponseTime: '1.2s',
    type: 'Customer Support',
  },
  {
    id: '2',
    name: 'Sales Assistant Beta',
    status: 'Active',
    healthMetric: 95,
    lastActive: '1 minute ago',
    conversations: 8,
    avgResponseTime: '0.8s',
    type: 'Sales',
  },
  {
    id: '3',
    name: 'Technical Support Gamma',
    status: 'Needs Training',
    healthMetric: 72,
    lastActive: '15 minutes ago',
    conversations: 3,
    avgResponseTime: '3.1s',
    type: 'Technical Support',
  },
  {
    id: '4',
    name: 'Data Analyst Delta',
    status: 'Active',
    healthMetric: 99,
    lastActive: '5 minutes ago',
    conversations: 5,
    avgResponseTime: '2.4s',
    type: 'Data Analysis',
  },
  {
    id: '5',
    name: 'Content Creator Epsilon',
    status: 'Error',
    healthMetric: 45,
    lastActive: '1 hour ago',
    conversations: 0,
    avgResponseTime: 'N/A',
    type: 'Content Creation',
  },
  {
    id: '6',
    name: 'Security Monitor Zeta',
    status: 'Active',
    healthMetric: 97,
    lastActive: '30 seconds ago',
    conversations: 15,
    avgResponseTime: '0.5s',
    type: 'Security',
  },
];

// Demo Escalation Queue Data
export const escalationQueueData: EscalationItem[] = [
  {
    id: '1',
    conversationId: 'CONV-2024-001',
    agentName: 'Customer Support Agent Alpha',
    reason: 'Complex billing dispute',
    timestamp: '2 minutes ago',
    priority: 'high',
    assignedTo: 'John Smith',
  },
  {
    id: '2',
    conversationId: 'CONV-2024-002',
    agentName: 'Sales Assistant Beta',
    reason: 'Enterprise contract negotiation',
    timestamp: '5 minutes ago',
    priority: 'urgent',
    assignedTo: 'Sarah Johnson',
  },
  {
    id: '3',
    conversationId: 'CONV-2024-003',
    agentName: 'Technical Support Gamma',
    reason: 'System integration issue',
    timestamp: '8 minutes ago',
    priority: 'medium',
    assignedTo: 'Mike Davis',
  },
  {
    id: '4',
    conversationId: 'CONV-2024-004',
    agentName: 'Data Analyst Delta',
    reason: 'Data export request',
    timestamp: '12 minutes ago',
    priority: 'low',
    assignedTo: 'Lisa Wilson',
  },
  {
    id: '5',
    conversationId: 'CONV-2024-005',
    agentName: 'Security Monitor Zeta',
    reason: 'Suspicious activity detected',
    timestamp: '15 minutes ago',
    priority: 'urgent',
    assignedTo: 'David Brown',
  },
];

// Demo Interaction Volume Data
export const interactionVolumeData: InteractionPoint[] = [
  { date: '2024-01-01', volume: 1200, successful: 1080, escalated: 120 },
  { date: '2024-01-02', volume: 1350, successful: 1215, escalated: 135 },
  { date: '2024-01-03', volume: 1280, successful: 1152, escalated: 128 },
  { date: '2024-01-04', volume: 1580, successful: 1422, escalated: 158 },
  { date: '2024-01-05', volume: 1450, successful: 1305, escalated: 145 },
  { date: '2024-01-06', volume: 1720, successful: 1548, escalated: 172 },
  { date: '2024-01-07', volume: 1890, successful: 1701, escalated: 189 },
  { date: '2024-01-08', volume: 1650, successful: 1485, escalated: 165 },
  { date: '2024-01-09', volume: 1820, successful: 1638, escalated: 182 },
  { date: '2024-01-10', volume: 1950, successful: 1755, escalated: 195 },
  { date: '2024-01-11', volume: 2100, successful: 1890, escalated: 210 },
  { date: '2024-01-12', volume: 1980, successful: 1782, escalated: 198 },
  { date: '2024-01-13', volume: 2250, successful: 2025, escalated: 225 },
  { date: '2024-01-14', volume: 2400, successful: 2160, escalated: 240 },
];

// Mock API functions
export const fetchKpiData = async (): Promise<KpiData[]> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  return kpiData;
};

export const fetchAgentStatusData = async (): Promise<AgentStatus[]> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  return agentStatusData;
};

export const fetchEscalationQueueData = async (): Promise<EscalationItem[]> => {
  await new Promise(resolve => setTimeout(resolve, 200));
  return escalationQueueData;
};

export const fetchInteractionVolumeData = async (): Promise<InteractionPoint[]> => {
  await new Promise(resolve => setTimeout(resolve, 400));
  return interactionVolumeData;
}; 