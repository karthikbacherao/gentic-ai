export interface AnalyticsData {
  totalConversations: number;
  activeUsers: number;
  avgResponseTime: number;
  customerSatisfaction: number;
  conversationVolume: number;
  leadsGenerated: number;
  resolutionRate: number;
  conversationTrends: Array<{
    date: string;
    conversations: number;
    users: number;
    satisfaction: number;
  }>;
  leadMetrics: Array<{
    date: string;
    leads: number;
    qualifiedLeads: number;
    conversionRate: number;
  }>;
  agentPerformance: Array<{
    agentName: string;
    conversations: number;
    resolutionRate: number;
    avgResponseTime: number;
    satisfaction: number;
  }>;
  topConversationTopics: Array<{
    topic: string;
    count: number;
    percentage: number;
  }>;
  hourlyActivity: Array<{
    hour: number;
    conversations: number;
    users: number;
  }>;
  weeklyTrends: Array<{
    week: string;
    conversations: number;
    leads: number;
    satisfaction: number;
  }>;
}

export const analyticsData: AnalyticsData = {
  totalConversations: 18450,
  activeUsers: 3240,
  avgResponseTime: 2.4,
  customerSatisfaction: 91,
  conversationVolume: 18450,
  leadsGenerated: 1247,
  resolutionRate: 87,

  conversationTrends: [
    { date: '2024-01-01', conversations: 120, users: 85, satisfaction: 88 },
    { date: '2024-01-02', conversations: 135, users: 92, satisfaction: 89 },
    { date: '2024-01-03', conversations: 142, users: 98, satisfaction: 90 },
    { date: '2024-01-04', conversations: 158, users: 105, satisfaction: 91 },
    { date: '2024-01-05', conversations: 165, users: 112, satisfaction: 92 },
    { date: '2024-01-06', conversations: 172, users: 118, satisfaction: 91 },
    { date: '2024-01-07', conversations: 180, users: 125, satisfaction: 93 },
  ],

  leadMetrics: [
    { date: '2024-01-01', leads: 45, qualifiedLeads: 32, conversionRate: 71.1 },
    { date: '2024-01-02', leads: 52, qualifiedLeads: 38, conversionRate: 73.1 },
    { date: '2024-01-03', leads: 48, qualifiedLeads: 35, conversionRate: 72.9 },
    { date: '2024-01-04', leads: 61, qualifiedLeads: 44, conversionRate: 72.1 },
    { date: '2024-01-05', leads: 58, qualifiedLeads: 42, conversionRate: 72.4 },
    { date: '2024-01-06', leads: 55, qualifiedLeads: 40, conversionRate: 72.7 },
    { date: '2024-01-07', leads: 67, qualifiedLeads: 48, conversionRate: 71.6 },
  ],

  agentPerformance: [
    {
      agentName: 'Customer Support Agent',
      conversations: 8450,
      resolutionRate: 89,
      avgResponseTime: 2.1,
      satisfaction: 93,
    },
    {
      agentName: 'Sales Agent',
      conversations: 6230,
      resolutionRate: 85,
      avgResponseTime: 2.8,
      satisfaction: 88,
    },
    {
      agentName: 'Technical Support Agent',
      conversations: 3770,
      resolutionRate: 82,
      avgResponseTime: 3.2,
      satisfaction: 86,
    },
  ],

  topConversationTopics: [
    { topic: 'Product Information', count: 4520, percentage: 24.5 },
    { topic: 'Pricing & Plans', count: 3870, percentage: 21.0 },
    { topic: 'Technical Support', count: 3240, percentage: 17.6 },
    { topic: 'Account Management', count: 2890, percentage: 15.7 },
    { topic: 'Feature Requests', count: 1930, percentage: 10.5 },
    { topic: 'General Inquiries', count: 2000, percentage: 10.8 },
  ],

  hourlyActivity: [
    { hour: 0, conversations: 45, users: 32 },
    { hour: 1, conversations: 38, users: 28 },
    { hour: 2, conversations: 32, users: 24 },
    { hour: 3, conversations: 28, users: 21 },
    { hour: 4, conversations: 25, users: 19 },
    { hour: 5, conversations: 22, users: 17 },
    { hour: 6, conversations: 35, users: 26 },
    { hour: 7, conversations: 68, users: 52 },
    { hour: 8, conversations: 125, users: 98 },
    { hour: 9, conversations: 198, users: 156 },
    { hour: 10, conversations: 245, users: 192 },
    { hour: 11, conversations: 267, users: 208 },
    { hour: 12, conversations: 289, users: 225 },
    { hour: 13, conversations: 312, users: 242 },
    { hour: 14, conversations: 298, users: 231 },
    { hour: 15, conversations: 276, users: 214 },
    { hour: 16, conversations: 234, users: 182 },
    { hour: 17, conversations: 198, users: 154 },
    { hour: 18, conversations: 167, users: 128 },
    { hour: 19, conversations: 145, users: 112 },
    { hour: 20, conversations: 123, users: 95 },
    { hour: 21, conversations: 98, users: 76 },
    { hour: 22, conversations: 76, users: 58 },
    { hour: 23, conversations: 58, users: 44 },
  ],

  weeklyTrends: [
    { week: 'Week 1', conversations: 1250, leads: 89, satisfaction: 88 },
    { week: 'Week 2', conversations: 1320, leads: 94, satisfaction: 89 },
    { week: 'Week 3', conversations: 1410, leads: 101, satisfaction: 90 },
    { week: 'Week 4', conversations: 1580, leads: 112, satisfaction: 91 },
    { week: 'Week 5', conversations: 1650, leads: 118, satisfaction: 92 },
    { week: 'Week 6', conversations: 1720, leads: 124, satisfaction: 91 },
    { week: 'Week 7', conversations: 1800, leads: 131, satisfaction: 93 },
  ],
}; 