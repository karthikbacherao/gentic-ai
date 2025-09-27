export interface AgentStatus {
  id: string;
  name: string;
  avatar?: string;
  status: 'On Call' | 'Wrap-up' | 'Available' | 'Break' | 'Training';
  callSentiment: 'positive' | 'negative' | 'neutral' | 'escalating';
  callDuration: number; // in seconds
  currentCallId?: string;
  customerName?: string;
  queueTime: number; // in seconds
  skills: string[];
  performance: {
    aht: number; // Average Handle Time in seconds
    fcr: number; // First Call Resolution percentage
    csat: number; // Customer Satisfaction score
  };
}

export interface LiveAlert {
  id: string;
  timestamp: string;
  agentId: string;
  agentName: string;
  alertType: 'Negative Sentiment' | 'Compliance Breach Risk' | 'Long Call Duration' | 'Customer Escalation' | 'System Issue';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  callId?: string;
  customerId?: string;
  resolved: boolean;
}

export interface ActiveCall {
  id: string;
  agentId: string;
  agentName: string;
  customerName: string;
  startTime: string;
  duration: number; // in seconds
  sentiment: 'positive' | 'negative' | 'neutral' | 'escalating';
  callType: 'inbound' | 'outbound' | 'transfer';
  queue: string;
  skills: string[];
  transcript: string;
}

export interface WhisperMessage {
  id: string;
  timestamp: string;
  sender: 'supervisor' | 'agent';
  message: string;
  type: 'whisper' | 'coaching' | 'intervention';
}

// Mock data for team performance KPIs
export const teamKPIData = {
  aht: 245, // Average Handle Time in seconds
  acw: 45, // After-Call Work in seconds
  fcr: 87.5, // First-Call Resolution percentage
  activeCalls: 12,
  totalAgents: 8,
  availableAgents: 3,
  onCallAgents: 4,
  wrapUpAgents: 1,
};

// Mock data for agent status board
export const agentStatusData: AgentStatus[] = [
  {
    id: '1',
    name: 'Sarah Johnson',
    avatar: '/static/images/avatar/1.jpg',
    status: 'On Call',
    callSentiment: 'positive',
    callDuration: 187,
    currentCallId: 'call_001',
    customerName: 'John Smith',
    queueTime: 0,
    skills: ['Technical Support', 'Billing', 'Product Knowledge'],
    performance: { aht: 230, fcr: 89, csat: 4.8 },
  },
  {
    id: '2',
    name: 'Mike Chen',
    avatar: '/static/images/avatar/2.jpg',
    status: 'On Call',
    callSentiment: 'escalating',
    callDuration: 342,
    currentCallId: 'call_002',
    customerName: 'Lisa Rodriguez',
    queueTime: 0,
    skills: ['Escalations', 'Complaints', 'Technical Support'],
    performance: { aht: 280, fcr: 85, csat: 4.6 },
  },
  {
    id: '3',
    name: 'Emily Davis',
    avatar: '/static/images/avatar/3.jpg',
    status: 'Wrap-up',
    callSentiment: 'neutral',
    callDuration: 0,
    queueTime: 0,
    skills: ['Billing', 'Account Management', 'Product Knowledge'],
    performance: { aht: 210, fcr: 92, csat: 4.9 },
  },
  {
    id: '4',
    name: 'David Wilson',
    avatar: '/static/images/avatar/4.jpg',
    status: 'Available',
    callSentiment: 'neutral',
    callDuration: 0,
    queueTime: 45,
    skills: ['Technical Support', 'Hardware', 'Software'],
    performance: { aht: 260, fcr: 88, csat: 4.7 },
  },
  {
    id: '5',
    name: 'Jessica Brown',
    avatar: '/static/images/avatar/5.jpg',
    status: 'On Call',
    callSentiment: 'negative',
    callDuration: 156,
    currentCallId: 'call_003',
    customerName: 'Robert Taylor',
    queueTime: 0,
    skills: ['Billing', 'Refunds', 'Account Management'],
    performance: { aht: 195, fcr: 91, csat: 4.5 },
  },
  {
    id: '6',
    name: 'Alex Thompson',
    avatar: '/static/images/avatar/6.jpg',
    status: 'Available',
    callSentiment: 'neutral',
    callDuration: 0,
    queueTime: 23,
    skills: ['Technical Support', 'Network', 'Security'],
    performance: { aht: 275, fcr: 86, csat: 4.6 },
  },
  {
    id: '7',
    name: 'Maria Garcia',
    avatar: '/static/images/avatar/7.jpg',
    status: 'Break',
    callSentiment: 'neutral',
    callDuration: 0,
    queueTime: 0,
    skills: ['Billing', 'Spanish Support', 'Account Management'],
    performance: { aht: 220, fcr: 90, csat: 4.8 },
  },
  {
    id: '8',
    name: 'James Lee',
    avatar: '/static/images/avatar/8.jpg',
    status: 'On Call',
    callSentiment: 'positive',
    callDuration: 89,
    currentCallId: 'call_004',
    customerName: 'Amanda White',
    queueTime: 0,
    skills: ['Technical Support', 'Mobile Apps', 'Product Knowledge'],
    performance: { aht: 240, fcr: 87, csat: 4.7 },
  },
];

// Mock data for live alerts
export const liveAlertsData: LiveAlert[] = [
  {
    id: '1',
    timestamp: '2024-01-14T15:30:00Z',
    agentId: '2',
    agentName: 'Mike Chen',
    alertType: 'Negative Sentiment',
    severity: 'high',
    description: 'Customer showing signs of frustration. Call duration: 5:42',
    callId: 'call_002',
    customerId: 'cust_123',
    resolved: false,
  },
  {
    id: '2',
    timestamp: '2024-01-14T15:28:00Z',
    agentId: '5',
    agentName: 'Jessica Brown',
    alertType: 'Compliance Breach Risk',
    severity: 'critical',
    description: 'Agent may be sharing sensitive information without verification',
    callId: 'call_003',
    customerId: 'cust_456',
    resolved: false,
  },
  {
    id: '3',
    timestamp: '2024-01-14T15:25:00Z',
    agentId: '1',
    agentName: 'Sarah Johnson',
    alertType: 'Long Call Duration',
    severity: 'medium',
    description: 'Call duration exceeds 3 minutes. Consider intervention.',
    callId: 'call_001',
    customerId: 'cust_789',
    resolved: true,
  },
  {
    id: '4',
    timestamp: '2024-01-14T15:22:00Z',
    agentId: '8',
    agentName: 'James Lee',
    alertType: 'Customer Escalation',
    severity: 'high',
    description: 'Customer requesting to speak with supervisor',
    callId: 'call_004',
    customerId: 'cust_012',
    resolved: false,
  },
];

// Mock data for active calls
export const activeCallsData: ActiveCall[] = [
  {
    id: 'call_001',
    agentId: '1',
    agentName: 'Sarah Johnson',
    customerName: 'John Smith',
    startTime: '2024-01-14T15:15:00Z',
    duration: 187,
    sentiment: 'positive',
    callType: 'inbound',
    queue: 'Technical Support',
    skills: ['Technical Support', 'Billing'],
    transcript: 'Customer: Hi, I need help with my internet connection. Agent: Hello! I can help you with that. What seems to be the issue? Customer: My internet keeps dropping every few minutes...',
  },
  {
    id: 'call_002',
    agentId: '2',
    agentName: 'Mike Chen',
    customerName: 'Lisa Rodriguez',
    startTime: '2024-01-14T15:10:00Z',
    duration: 342,
    sentiment: 'escalating',
    callType: 'inbound',
    queue: 'Escalations',
    skills: ['Escalations', 'Complaints'],
    transcript: 'Customer: This is ridiculous! I\'ve been on hold for 20 minutes! Agent: I understand your frustration. Let me help you resolve this issue. Customer: I want to speak to your manager right now!',
  },
  {
    id: 'call_003',
    agentId: '5',
    agentName: 'Jessica Brown',
    customerName: 'Robert Taylor',
    startTime: '2024-01-14T15:20:00Z',
    duration: 156,
    sentiment: 'negative',
    callType: 'inbound',
    queue: 'Billing',
    skills: ['Billing', 'Refunds'],
    transcript: 'Customer: I want a refund for last month\'s charges. Agent: I can help you with that. Let me verify your account information. Customer: My account number is 123456789...',
  },
  {
    id: 'call_004',
    agentId: '8',
    agentName: 'James Lee',
    customerName: 'Amanda White',
    startTime: '2024-01-14T15:25:00Z',
    duration: 89,
    sentiment: 'positive',
    callType: 'inbound',
    queue: 'Technical Support',
    skills: ['Technical Support', 'Mobile Apps'],
    transcript: 'Customer: Hi, I love your new mobile app! Agent: Thank you! I\'m glad you\'re enjoying it. How can I help you today? Customer: I just wanted to know if there are any new features...',
  },
];

// Mock whisper messages for a call
export const whisperMessagesData: WhisperMessage[] = [
  {
    id: '1',
    timestamp: '2024-01-14T15:30:00Z',
    sender: 'supervisor',
    message: 'Customer seems frustrated. Try to empathize more and offer a solution.',
    type: 'coaching',
  },
  {
    id: '2',
    timestamp: '2024-01-14T15:31:00Z',
    sender: 'agent',
    message: 'Understood. I\'ll try a different approach.',
    type: 'whisper',
  },
  {
    id: '3',
    timestamp: '2024-01-14T15:32:00Z',
    sender: 'supervisor',
    message: 'Good. Remember to use the troubleshooting script.',
    type: 'coaching',
  },
];

// Mock API functions
export const fetchTeamKPIs = async () => {
  await new Promise(resolve => setTimeout(resolve, 200));
  return teamKPIData;
};

export const fetchAgentStatus = async () => {
  await new Promise(resolve => setTimeout(resolve, 300));
  return agentStatusData;
};

export const fetchLiveAlerts = async () => {
  await new Promise(resolve => setTimeout(resolve, 400));
  return liveAlertsData;
};

export const fetchActiveCalls = async () => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return activeCallsData;
};

export const fetchWhisperMessages = async (callId: string) => {
  await new Promise(resolve => setTimeout(resolve, 200));
  return whisperMessagesData;
}; 