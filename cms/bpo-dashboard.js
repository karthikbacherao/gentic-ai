// CMS config for Agentic AI BPO Operations Dashboard
// All visible content, navigation, and menu items should be loaded from here.

const bpoDashboardConfig = {
  navigation: [
    { label: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
    { label: 'Agents', path: '/dashboard/agents', icon: 'people' },
    { label: 'Customers', path: '/dashboard/customers', icon: 'group' },
    { label: 'Alerts', path: '/dashboard/alerts', icon: 'warning' },
    { label: 'Settings', path: '/dashboard/settings', icon: 'settings' },
  ],
  header: {
    title: 'Agentic AI BPO Operations Dashboard',
    quickActions: [
      { label: 'Generate Executive Summary', action: 'exportSummary' },
      { label: 'Create New Alert Rule', action: 'createAlertRule' },
      { label: 'Access Agent Training', action: 'openTraining' },
    ],
    filters: {
      campaigns: [
        'Customer Support - Inbound',
        'Sales - Outbound',
        'Tech Support',
      ],
      periods: [
        'Last Hour',
        'Today',
        'Last 7 Days',
        'Custom Range',
      ],
    },
    searchPlaceholder: 'Search agent, customer, ticket...'
  },
  sections: {
    performanceOverview: {
      title: 'Real-Time Performance Overview',
      kpis: [
        { key: 'aht', label: 'Average Handle Time', target: '00:04:00' },
        { key: 'sla', label: 'SLA Adherence', target: '80/20 in 15s' },
        { key: 'csat', label: 'CSAT Score', target: '90%' },
        { key: 'fcr', label: 'First Contact Resolution', target: '85%' },
        { key: 'occupancy', label: 'Occupancy Rate', target: '85%' },
      ],
    },
    predictiveAnalytics: {
      title: 'Predictive Analytics & Anomaly Detection',
      forecast: { label: 'Queue Volume & Staffing Forecast' },
      anomaly: { label: 'Agent Performance Anomaly Detection' },
      sentiment: { label: 'Sentiment & Issue Trends' },
      churn: { label: 'Customer Churn Risk' },
    },
    agentDeepDive: {
      title: 'Agent & Interaction Deep Dive',
      table: { label: 'Agent Performance Table' },
      coaching: { label: 'Coaching Recommendations' },
    },
    customerInteraction: {
      title: 'Customer Interaction Playback & Analysis',
      list: { label: 'Recent Interactions List' },
      details: { label: 'Interaction Details Modal' },
    },
    workflowAlerts: {
      title: 'Automated Workflow & Alert Management',
      alerts: { label: 'Active Alerts Table' },
      rules: { label: 'Rule Configuration Form' },
      remediation: { label: 'Remediation Tracker' },
    },
  },
};

export default bpoDashboardConfig; 