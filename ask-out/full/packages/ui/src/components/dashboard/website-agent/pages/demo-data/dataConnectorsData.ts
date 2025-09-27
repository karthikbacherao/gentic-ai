export interface DataConnector {
  id: string;
  name: string;
  type: 'crm' | 'database' | 'api' | 'email' | 'calendar' | 'chat' | 'analytics' | 'ecommerce';
  provider: string;
  status: 'connected' | 'disconnected' | 'error' | 'syncing';
  lastSync: string;
  nextSync: string;
  syncFrequency: string;
  connectedAgents: string[];
  dataTypes: string[];
  recordCount: number;
  lastRecordUpdate: string;
  errorMessage?: string;
  syncProgress?: number;
  credentials: {
    type: 'api_key' | 'oauth' | 'username_password' | 'connection_string';
    status: 'valid' | 'expired' | 'invalid';
    lastVerified: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface DataConnectorStats {
  totalConnectors: number;
  activeConnectors: number;
  totalRecords: number;
  syncErrors: number;
  lastSync: string;
  averageSyncTime: number;
}

export const dataConnectorStats: DataConnectorStats = {
  totalConnectors: 12,
  activeConnectors: 10,
  totalRecords: 45678,
  syncErrors: 1,
  lastSync: '2024-01-20T10:30:00Z',
  averageSyncTime: 2.1, // minutes
};

export const dataConnectors: DataConnector[] = [
  {
    id: 'connector-1',
    name: 'Salesforce CRM',
    type: 'crm',
    provider: 'Salesforce',
    status: 'connected',
    lastSync: '2024-01-20T10:30:00Z',
    nextSync: '2024-01-20T11:30:00Z',
    syncFrequency: 'Every hour',
    connectedAgents: ['Sales Agent', 'Lead Qualification Agent'],
    dataTypes: ['Leads', 'Contacts', 'Opportunities', 'Accounts'],
    recordCount: 12500,
    lastRecordUpdate: '2024-01-20T10:25:00Z',
    credentials: {
      type: 'oauth',
      status: 'valid',
      lastVerified: '2024-01-20T10:30:00Z',
    },
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-01-20T10:30:00Z',
  },
  {
    id: 'connector-2',
    name: 'HubSpot Marketing',
    type: 'crm',
    provider: 'HubSpot',
    status: 'connected',
    lastSync: '2024-01-20T10:15:00Z',
    nextSync: '2024-01-20T11:15:00Z',
    syncFrequency: 'Every hour',
    connectedAgents: ['Marketing Agent', 'Lead Qualification Agent'],
    dataTypes: ['Contacts', 'Companies', 'Deals', 'Email Campaigns'],
    recordCount: 8900,
    lastRecordUpdate: '2024-01-20T10:10:00Z',
    credentials: {
      type: 'api_key',
      status: 'valid',
      lastVerified: '2024-01-20T10:15:00Z',
    },
    createdAt: '2024-01-12T14:30:00Z',
    updatedAt: '2024-01-20T10:15:00Z',
  },
  {
    id: 'connector-3',
    name: 'PostgreSQL Database',
    type: 'database',
    provider: 'PostgreSQL',
    status: 'connected',
    lastSync: '2024-01-20T10:00:00Z',
    nextSync: '2024-01-20T11:00:00Z',
    syncFrequency: 'Every hour',
    connectedAgents: ['Analytics Agent', 'Data Agent'],
    dataTypes: ['User Data', 'Transaction History', 'Product Catalog'],
    recordCount: 23400,
    lastRecordUpdate: '2024-01-20T09:55:00Z',
    credentials: {
      type: 'connection_string',
      status: 'valid',
      lastVerified: '2024-01-20T10:00:00Z',
    },
    createdAt: '2024-01-05T11:20:00Z',
    updatedAt: '2024-01-20T10:00:00Z',
  },
  {
    id: 'connector-4',
    name: 'Zendesk Support',
    type: 'chat',
    provider: 'Zendesk',
    status: 'syncing',
    lastSync: '2024-01-20T09:45:00Z',
    nextSync: '2024-01-20T10:45:00Z',
    syncFrequency: 'Every 15 minutes',
    connectedAgents: ['Customer Support Agent'],
    dataTypes: ['Tickets', 'Conversations', 'User Feedback'],
    recordCount: 5600,
    lastRecordUpdate: '2024-01-20T09:40:00Z',
    syncProgress: 75,
    credentials: {
      type: 'api_key',
      status: 'valid',
      lastVerified: '2024-01-20T09:45:00Z',
    },
    createdAt: '2024-01-08T16:45:00Z',
    updatedAt: '2024-01-20T09:45:00Z',
  },
  {
    id: 'connector-5',
    name: 'Google Calendar',
    type: 'calendar',
    provider: 'Google',
    status: 'connected',
    lastSync: '2024-01-20T09:30:00Z',
    nextSync: '2024-01-20T10:30:00Z',
    syncFrequency: 'Every 30 minutes',
    connectedAgents: ['Scheduling Agent', 'HR Agent'],
    dataTypes: ['Events', 'Meetings', 'Appointments'],
    recordCount: 1200,
    lastRecordUpdate: '2024-01-20T09:25:00Z',
    credentials: {
      type: 'oauth',
      status: 'valid',
      lastVerified: '2024-01-20T09:30:00Z',
    },
    createdAt: '2024-01-15T10:15:00Z',
    updatedAt: '2024-01-20T09:30:00Z',
  },
  {
    id: 'connector-6',
    name: 'Shopify Store',
    type: 'ecommerce',
    provider: 'Shopify',
    status: 'connected',
    lastSync: '2024-01-20T09:15:00Z',
    nextSync: '2024-01-20T10:15:00Z',
    syncFrequency: 'Every 30 minutes',
    connectedAgents: ['E-commerce Agent', 'Customer Support Agent'],
    dataTypes: ['Products', 'Orders', 'Customers', 'Inventory'],
    recordCount: 3400,
    lastRecordUpdate: '2024-01-20T09:10:00Z',
    credentials: {
      type: 'api_key',
      status: 'valid',
      lastVerified: '2024-01-20T09:15:00Z',
    },
    createdAt: '2024-01-03T13:20:00Z',
    updatedAt: '2024-01-20T09:15:00Z',
  },
  {
    id: 'connector-7',
    name: 'Gmail Integration',
    type: 'email',
    provider: 'Gmail',
    status: 'connected',
    lastSync: '2024-01-20T09:00:00Z',
    nextSync: '2024-01-20T10:00:00Z',
    syncFrequency: 'Every 15 minutes',
    connectedAgents: ['Email Support Agent'],
    dataTypes: ['Emails', 'Attachments', 'Labels'],
    recordCount: 8900,
    lastRecordUpdate: '2024-01-20T08:55:00Z',
    credentials: {
      type: 'oauth',
      status: 'valid',
      lastVerified: '2024-01-20T09:00:00Z',
    },
    createdAt: '2024-01-07T09:30:00Z',
    updatedAt: '2024-01-20T09:00:00Z',
  },
  {
    id: 'connector-8',
    name: 'Google Analytics',
    type: 'analytics',
    provider: 'Google Analytics',
    status: 'connected',
    lastSync: '2024-01-20T08:45:00Z',
    nextSync: '2024-01-20T09:45:00Z',
    syncFrequency: 'Every hour',
    connectedAgents: ['Analytics Agent', 'Marketing Agent'],
    dataTypes: ['Page Views', 'User Behavior', 'Traffic Sources'],
    recordCount: 15600,
    lastRecordUpdate: '2024-01-20T08:40:00Z',
    credentials: {
      type: 'oauth',
      status: 'valid',
      lastVerified: '2024-01-20T08:45:00Z',
    },
    createdAt: '2024-01-06T12:45:00Z',
    updatedAt: '2024-01-20T08:45:00Z',
  },
  {
    id: 'connector-9',
    name: 'Slack Workspace',
    type: 'chat',
    provider: 'Slack',
    status: 'error',
    lastSync: '2024-01-20T08:30:00Z',
    nextSync: '2024-01-20T09:30:00Z',
    syncFrequency: 'Every 15 minutes',
    connectedAgents: ['Internal Support Agent'],
    dataTypes: ['Messages', 'Channels', 'Files'],
    recordCount: 7800,
    lastRecordUpdate: '2024-01-20T08:25:00Z',
    errorMessage: 'API rate limit exceeded',
    credentials: {
      type: 'oauth',
      status: 'valid',
      lastVerified: '2024-01-20T08:30:00Z',
    },
    createdAt: '2024-01-09T15:10:00Z',
    updatedAt: '2024-01-20T08:30:00Z',
  },
  {
    id: 'connector-10',
    name: 'MySQL Database',
    type: 'database',
    provider: 'MySQL',
    status: 'disconnected',
    lastSync: '2024-01-19T16:00:00Z',
    nextSync: '2024-01-20T10:00:00Z',
    syncFrequency: 'Daily',
    connectedAgents: ['Legacy Data Agent'],
    dataTypes: ['Legacy Data', 'Historical Records'],
    recordCount: 4500,
    lastRecordUpdate: '2024-01-19T15:55:00Z',
    credentials: {
      type: 'connection_string',
      status: 'expired',
      lastVerified: '2024-01-19T16:00:00Z',
    },
    createdAt: '2024-01-02T08:20:00Z',
    updatedAt: '2024-01-19T16:00:00Z',
  },
  {
    id: 'connector-11',
    name: 'Stripe Payments',
    type: 'api',
    provider: 'Stripe',
    status: 'connected',
    lastSync: '2024-01-20T08:15:00Z',
    nextSync: '2024-01-20T09:15:00Z',
    syncFrequency: 'Every 30 minutes',
    connectedAgents: ['Payment Support Agent'],
    dataTypes: ['Transactions', 'Customers', 'Subscriptions'],
    recordCount: 3200,
    lastRecordUpdate: '2024-01-20T08:10:00Z',
    credentials: {
      type: 'api_key',
      status: 'valid',
      lastVerified: '2024-01-20T08:15:00Z',
    },
    createdAt: '2024-01-11T14:25:00Z',
    updatedAt: '2024-01-20T08:15:00Z',
  },
  {
    id: 'connector-12',
    name: 'Intercom Chat',
    type: 'chat',
    provider: 'Intercom',
    status: 'connected',
    lastSync: '2024-01-20T08:00:00Z',
    nextSync: '2024-01-20T09:00:00Z',
    syncFrequency: 'Every 15 minutes',
    connectedAgents: ['Live Chat Agent'],
    dataTypes: ['Conversations', 'Users', 'Messages'],
    recordCount: 4100,
    lastRecordUpdate: '2024-01-20T07:55:00Z',
    credentials: {
      type: 'api_key',
      status: 'valid',
      lastVerified: '2024-01-20T08:00:00Z',
    },
    createdAt: '2024-01-13T11:40:00Z',
    updatedAt: '2024-01-20T08:00:00Z',
  },
];

export const connectorTypes = [
  { type: 'crm', name: 'CRM Systems', icon: '👥', providers: ['Salesforce', 'HubSpot', 'Pipedrive', 'Zoho'] },
  { type: 'database', name: 'Databases', icon: '🗄️', providers: ['PostgreSQL', 'MySQL', 'MongoDB', 'SQL Server'] },
  { type: 'api', name: 'APIs', icon: '🔌', providers: ['REST API', 'GraphQL', 'Webhook', 'Custom'] },
  { type: 'email', name: 'Email', icon: '📧', providers: ['Gmail', 'Outlook', 'SMTP', 'IMAP'] },
  { type: 'calendar', name: 'Calendar', icon: '📅', providers: ['Google Calendar', 'Outlook Calendar', 'iCal'] },
  { type: 'chat', name: 'Chat Platforms', icon: '💬', providers: ['Slack', 'Discord', 'Teams', 'Zendesk'] },
  { type: 'analytics', name: 'Analytics', icon: '📊', providers: ['Google Analytics', 'Mixpanel', 'Amplitude'] },
  { type: 'ecommerce', name: 'E-commerce', icon: '🛒', providers: ['Shopify', 'WooCommerce', 'Magento'] },
]; 