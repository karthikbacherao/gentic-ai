// Synthetic alerts, rule config, and remediation tracker data for BPO Dashboard demo

export const alertsData = [
  {
    alertId: 'AL001',
    alertType: 'High AHT Agent',
    event: 'AHT > 5:00 for 3 agents',
    affected: ['Bob Smith', 'Frank Wu', 'Carlos Rivera'],
    timestamp: '2024-06-27 13:50',
    severity: 'high',
    status: 'new',
    actions: ['Acknowledge', 'Assign to Team Lead', 'Dismiss'],
  },
  {
    alertId: 'AL002',
    alertType: 'SLA Breach Imminent',
    event: 'SLA < 80% for 10 min',
    affected: ['Support Team'],
    timestamp: '2024-06-27 13:40',
    severity: 'medium',
    status: 'acknowledged',
    actions: ['View Details', 'Dismiss'],
  },
  {
    alertId: 'AL003',
    alertType: 'Negative Sentiment Spike',
    event: 'Negative sentiment > 30% in last hour',
    affected: ['Sales Team'],
    timestamp: '2024-06-27 13:30',
    severity: 'high',
    status: 'new',
    actions: ['Acknowledge', 'Dismiss'],
  },
];

export const ruleConfigData = [
  {
    ruleId: 'R001',
    trigger: 'AHT > 5:00 for 5 min',
    action: 'Send email to Team Lead',
    enabled: true,
  },
  {
    ruleId: 'R002',
    trigger: 'CSAT < 80%',
    action: 'Flag agent for coaching',
    enabled: true,
  },
  {
    ruleId: 'R003',
    trigger: 'Keyword "cancel" detected 3 times in hour',
    action: 'Push notification to Dashboard',
    enabled: false,
  },
];

export const remediationTrackerData = [
  {
    remediationId: 'RM001',
    action: 'System adjusted queue priority for Support Team',
    status: 'success',
    timestamp: '2024-06-27 13:55',
  },
  {
    remediationId: 'RM002',
    action: 'Agent Bob Smith received automated feedback on AHT',
    status: 'success',
    timestamp: '2024-06-27 13:52',
  },
  {
    remediationId: 'RM003',
    action: 'Auto-escalated ticket for customer C1002',
    status: 'failure',
    timestamp: '2024-06-27 13:48',
  },
]; 