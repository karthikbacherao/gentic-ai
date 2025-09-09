// Synthetic predictive analytics data for BPO Dashboard demo

export const forecastData = {
  labels: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'],
  callVolume: [120, 140, 160, 180, 200, 220, 210, 190],
  chatVolume: [60, 70, 80, 90, 100, 110, 105, 95],
  recommendedStaffing: [10, 12, 14, 16, 18, 20, 19, 17],
};

export const anomalyData = [
  { agentId: 'A001', aht: 210, csat: 92, interactions: 50, status: 'optimal' },
  { agentId: 'A002', aht: 250, csat: 85, interactions: 40, status: 'needs_attention' },
  { agentId: 'A003', aht: 300, csat: 78, interactions: 30, status: 'critical' },
  { agentId: 'A004', aht: 220, csat: 90, interactions: 45, status: 'optimal' },
  { agentId: 'A005', aht: 190, csat: 95, interactions: 60, status: 'optimal' },
];

export const sentimentTrends = {
  wordCloud: [
    { word: 'billing', count: 32 },
    { word: 'delay', count: 28 },
    { word: 'refund', count: 25 },
    { word: 'technical', count: 22 },
    { word: 'support', count: 20 },
    { word: 'cancel', count: 18 },
    { word: 'glitch', count: 15 },
  ],
  topIssues: [
    { issue: 'Billing Dispute', count: 32 },
    { issue: 'Technical Glitch', count: 22 },
    { issue: 'Product Feature X', count: 18 },
    { issue: 'Long Wait Time', count: 15 },
    { issue: 'Refund Delay', count: 12 },
  ],
};

export const churnRisk = [
  { customerId: 'C1001', lastInteraction: '2024-06-27 13:45', reason: 'Multiple Unresolved Issues', riskScore: 92 },
  { customerId: 'C1002', lastInteraction: '2024-06-27 12:30', reason: 'Negative Sentiment on Last 3 Calls', riskScore: 88 },
  { customerId: 'C1003', lastInteraction: '2024-06-27 11:10', reason: 'Escalated Twice in 7 Days', riskScore: 85 },
  { customerId: 'C1004', lastInteraction: '2024-06-27 10:50', reason: 'Requested Cancellation', riskScore: 80 },
  { customerId: 'C1005', lastInteraction: '2024-06-27 09:20', reason: 'Low CSAT, High AHT', riskScore: 78 },
]; 