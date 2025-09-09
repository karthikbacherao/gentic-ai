export interface FunnelStage {
  stage: string;
  count: number;
  percentage: number;
  dropoff: number;
}

export interface IntentPerformance {
  id: string;
  intentName: string;
  frequency: number;
  accuracyRate: number;
  resolutionRate: number;
  avgResponseTime: number;
}

export interface SentimentDataPoint {
  date: string;
  positive: number;
  negative: number;
  neutral: number;
}

export interface ConversationLog {
  id: string;
  timestamp: string;
  duration: number;
  status: 'completed' | 'escalated' | 'abandoned';
  sentiment: 'positive' | 'negative' | 'neutral';
  snippet: string;
  fullTranscript: string;
  userId: string;
  agentId: string;
  tags: string[];
}

// Mock data for funnel analysis
export const funnelData: FunnelStage[] = [
  { stage: 'Initiated', count: 1250, percentage: 100, dropoff: 0 },
  { stage: 'Intent Identified', count: 1187, percentage: 95, dropoff: 5 },
  { stage: 'Info Provided', count: 1068, percentage: 85.4, dropoff: 9.6 },
  { stage: 'Resolved', count: 938, percentage: 75, dropoff: 10.4 },
  { stage: 'Escalated', count: 125, percentage: 10, dropoff: 65 },
];

// Mock data for intent performance
export const intentPerformanceData: IntentPerformance[] = [
  {
    id: '1',
    intentName: 'Order Status Inquiry',
    frequency: 342,
    accuracyRate: 94.2,
    resolutionRate: 89.5,
    avgResponseTime: 2.3,
  },
  {
    id: '2',
    intentName: 'Product Information',
    frequency: 298,
    accuracyRate: 91.8,
    resolutionRate: 87.2,
    avgResponseTime: 1.8,
  },
  {
    id: '3',
    intentName: 'Technical Support',
    frequency: 156,
    accuracyRate: 88.5,
    resolutionRate: 72.1,
    avgResponseTime: 4.2,
  },
  {
    id: '4',
    intentName: 'Billing Questions',
    frequency: 134,
    accuracyRate: 96.1,
    resolutionRate: 91.8,
    avgResponseTime: 2.1,
  },
  {
    id: '5',
    intentName: 'Account Management',
    frequency: 98,
    accuracyRate: 93.7,
    resolutionRate: 85.4,
    avgResponseTime: 3.1,
  },
  {
    id: '6',
    intentName: 'Returns & Refunds',
    frequency: 87,
    accuracyRate: 89.2,
    resolutionRate: 78.6,
    avgResponseTime: 3.8,
  },
];

// Mock data for sentiment trend analysis
export const sentimentTrendData: SentimentDataPoint[] = [
  { date: '2024-01-01', positive: 78, negative: 12, neutral: 10 },
  { date: '2024-01-02', positive: 82, negative: 8, neutral: 10 },
  { date: '2024-01-03', positive: 75, negative: 15, neutral: 10 },
  { date: '2024-01-04', positive: 85, negative: 10, neutral: 5 },
  { date: '2024-01-05', positive: 79, negative: 13, neutral: 8 },
  { date: '2024-01-06', positive: 88, negative: 7, neutral: 5 },
  { date: '2024-01-07', positive: 81, negative: 11, neutral: 8 },
  { date: '2024-01-08', positive: 83, negative: 9, neutral: 8 },
  { date: '2024-01-09', positive: 76, negative: 14, neutral: 10 },
  { date: '2024-01-10', positive: 87, negative: 8, neutral: 5 },
  { date: '2024-01-11', positive: 80, negative: 12, neutral: 8 },
  { date: '2024-01-12', positive: 84, negative: 10, neutral: 6 },
  { date: '2024-01-13', positive: 79, negative: 13, neutral: 8 },
  { date: '2024-01-14', positive: 86, negative: 9, neutral: 5 },
];

// Mock data for conversation logs
export const conversationLogsData: ConversationLog[] = [
  {
    id: '1',
    timestamp: '2024-01-14T10:30:00Z',
    duration: 245,
    status: 'completed',
    sentiment: 'positive',
    snippet: 'User: Hi, I need help with my order [REDACTED]. Agent: I can help you with that...',
    fullTranscript: `User: Hi, I need help with my order [REDACTED].
Agent: Hello! I'd be happy to help you with your order. I can see your order number is [REDACTED]. What specific assistance do you need?

User: I want to know when it will be delivered.
Agent: Let me check the delivery status for you. Your order [REDACTED] is currently in transit and scheduled for delivery on January 16th, 2024.

User: That's great! Can you also tell me what's in the package?
Agent: I can see that your order [REDACTED] contains: 1x Wireless Headphones, 1x USB-C Cable, and 1x User Manual.

User: Perfect! Thank you so much for your help.
Agent: You're very welcome! Is there anything else I can assist you with today?

User: No, that's all I needed. Thanks!
Agent: Have a wonderful day! Thank you for choosing our service.`,
    userId: 'user_12345',
    agentId: 'agent_virtual_001',
    tags: ['order_status', 'delivery', 'product_info'],
  },
  {
    id: '2',
    timestamp: '2024-01-14T11:15:00Z',
    duration: 180,
    status: 'completed',
    sentiment: 'neutral',
    snippet: 'User: I have a question about my account. Agent: Sure, I can help you with account-related questions...',
    fullTranscript: `User: I have a question about my account.
Agent: Sure, I can help you with account-related questions. Could you please provide your account number or email address?

User: My email is [REDACTED]@email.com
Agent: Thank you. I can see your account is active. What specific question do you have?

User: I want to update my billing address.
Agent: I can help you update your billing address. The current address on file is [REDACTED]. What's the new address?

User: [REDACTED]
Agent: I've updated your billing address. You'll receive a confirmation email shortly.

User: Thank you.
Agent: You're welcome! Is there anything else I can help you with?`,
    userId: 'user_67890',
    agentId: 'agent_virtual_001',
    tags: ['account_management', 'billing', 'address_update'],
  },
  {
    id: '3',
    timestamp: '2024-01-14T12:00:00Z',
    duration: 320,
    status: 'escalated',
    sentiment: 'negative',
    snippet: 'User: I\'m having trouble with the product I received. Agent: I understand your concern...',
    fullTranscript: `User: I'm having trouble with the product I received.
Agent: I understand your concern. Could you tell me more about the issue you're experiencing?

User: The wireless headphones I ordered aren't working properly. They keep disconnecting.
Agent: I'm sorry to hear that. Let me help you troubleshoot this issue. Have you tried resetting the headphones?

User: Yes, I've tried everything in the manual. Nothing works.
Agent: I understand this is frustrating. Since this appears to be a hardware issue, I'll need to escalate this to our technical support team.

User: That's what I was afraid of. This is ridiculous.
Agent: I apologize for the inconvenience. I'm connecting you with a technical specialist who can better assist you with this hardware issue.

[ESCALATED TO HUMAN AGENT]`,
    userId: 'user_11111',
    agentId: 'agent_virtual_001',
    tags: ['technical_support', 'hardware_issue', 'escalation'],
  },
  {
    id: '4',
    timestamp: '2024-01-14T13:45:00Z',
    duration: 95,
    status: 'completed',
    sentiment: 'positive',
    snippet: 'User: How do I return an item? Agent: I can help you with the return process...',
    fullTranscript: `User: How do I return an item?
Agent: I can help you with the return process. What's the order number for the item you'd like to return?

User: [REDACTED]
Agent: I can see your order [REDACTED]. You can initiate a return through your account dashboard or I can help you start the process now.

User: Can you help me start it now?
Agent: Absolutely! I've initiated the return for order [REDACTED]. You'll receive a return label via email within 24 hours.

User: Perfect! Thank you.
Agent: You're welcome! The return label will be sent to [REDACTED]@email.com.`,
    userId: 'user_22222',
    agentId: 'agent_virtual_001',
    tags: ['returns', 'refunds', 'customer_service'],
  },
  {
    id: '5',
    timestamp: '2024-01-14T14:20:00Z',
    duration: 150,
    status: 'abandoned',
    sentiment: 'neutral',
    snippet: 'User: What are your business hours? Agent: Our customer service is available 24/7...',
    fullTranscript: `User: What are your business hours?
Agent: Our customer service is available 24/7 through our virtual agents and live chat. For phone support, we're available Monday through Friday, 8 AM to 8 PM EST.

User: What about weekends?
Agent: Our phone support is available on weekends from 9 AM to 6 PM EST.

User: [USER DISCONNECTED]`,
    userId: 'user_33333',
    agentId: 'agent_virtual_001',
    tags: ['business_hours', 'customer_service'],
  },
];

// Mock API functions
export const fetchFunnelData = async (): Promise<FunnelStage[]> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  return funnelData;
};

export const fetchIntentPerformance = async (): Promise<IntentPerformance[]> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  return intentPerformanceData;
};

export const fetchSentimentTrends = async (): Promise<SentimentDataPoint[]> => {
  await new Promise(resolve => setTimeout(resolve, 400));
  return sentimentTrendData;
};

export const fetchConversationLogs = async (): Promise<ConversationLog[]> => {
  await new Promise(resolve => setTimeout(resolve, 600));
  return conversationLogsData;
}; 