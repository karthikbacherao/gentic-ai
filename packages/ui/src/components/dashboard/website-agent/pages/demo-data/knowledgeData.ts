export interface KnowledgeSource {
  id: string;
  name: string;
  type: 'website' | 'document' | 'database' | 'api' | 'crm' | 'knowledge-base';
  status: 'active' | 'syncing' | 'error' | 'inactive';
  description: string;
  url?: string;
  lastSync: string;
  syncFrequency: string;
  documentCount?: number;
  pageCount?: number;
  recordCount?: number;
  size?: string;
  tags: string[];
  connectedAgents: string[];
  syncProgress?: number;
  errorMessage?: string;
}

export interface KnowledgeSourceType {
  id: string;
  name: string;
  description: string;
  icon: string;
  features: string[];
  setupTime: string;
  supportedFormats?: string[];
}

export interface KnowledgeStats {
  totalSources: number;
  activeSources: number;
  syncingSources: number;
  errorSources: number;
  totalDocuments: number;
  totalPages: number;
  lastSync: string;
  syncSuccessRate: number;
}

export const knowledgeStats: KnowledgeStats = {
  totalSources: 8,
  activeSources: 6,
  syncingSources: 1,
  errorSources: 1,
  totalDocuments: 1247,
  totalPages: 856,
  lastSync: '2 minutes ago',
  syncSuccessRate: 94.2,
};

export const allKnowledgeSources: KnowledgeSource[] = [
  {
    id: 'ks-1',
    name: 'Company Website',
    type: 'website',
    status: 'active',
    description: 'Main company website with product information and FAQs',
    url: 'https://example.com',
    lastSync: '2 minutes ago',
    syncFrequency: 'Every 6 hours',
    pageCount: 156,
    size: '2.3 MB',
    tags: ['Public', 'Product Info', 'FAQ'],
    connectedAgents: ['Customer Support Bot', 'Sales Agent'],
  },
  {
    id: 'ks-2',
    name: 'Product Documentation',
    type: 'document',
    status: 'active',
    description: 'Comprehensive product documentation and user guides',
    lastSync: '1 hour ago',
    syncFrequency: 'Daily',
    documentCount: 45,
    size: '15.7 MB',
    tags: ['Technical', 'User Guides', 'API Docs'],
    connectedAgents: ['Technical Support Bot', 'Customer Support Bot'],
  },
  {
    id: 'ks-3',
    name: 'Salesforce CRM',
    type: 'crm',
    status: 'syncing',
    description: 'Customer relationship management data and contact information',
    lastSync: '5 minutes ago',
    syncFrequency: 'Real-time',
    recordCount: 1247,
    size: '8.9 MB',
    tags: ['CRM', 'Contacts', 'Sales'],
    connectedAgents: ['Lead Qualification Agent', 'Sales Agent'],
    syncProgress: 75,
  },
  {
    id: 'ks-4',
    name: 'Internal Knowledge Base',
    type: 'knowledge-base',
    status: 'active',
    description: 'Internal company knowledge base with policies and procedures',
    lastSync: '30 minutes ago',
    syncFrequency: 'Every 4 hours',
    documentCount: 89,
    size: '12.1 MB',
    tags: ['Internal', 'Policies', 'Procedures'],
    connectedAgents: ['HR Assistant'],
  },
  {
    id: 'ks-5',
    name: 'Customer Support Tickets',
    type: 'database',
    status: 'error',
    description: 'Historical customer support tickets and resolutions',
    lastSync: '2 hours ago',
    syncFrequency: 'Every 2 hours',
    recordCount: 3456,
    size: '25.3 MB',
    tags: ['Support', 'Tickets', 'Resolutions'],
    connectedAgents: ['Customer Support Bot'],
    errorMessage: 'Connection timeout - retrying in 5 minutes',
  },
  {
    id: 'ks-6',
    name: 'Product Catalog API',
    type: 'api',
    status: 'active',
    description: 'Real-time product catalog and inventory information',
    url: 'https://api.example.com/products',
    lastSync: '1 minute ago',
    syncFrequency: 'Real-time',
    recordCount: 234,
    size: '1.2 MB',
    tags: ['API', 'Products', 'Inventory'],
    connectedAgents: ['Sales Agent', 'Product Recommendation Agent'],
  },
  {
    id: 'ks-7',
    name: 'Marketing Materials',
    type: 'document',
    status: 'active',
    description: 'Marketing brochures, presentations, and promotional content',
    lastSync: '3 hours ago',
    syncFrequency: 'Weekly',
    documentCount: 23,
    size: '45.8 MB',
    tags: ['Marketing', 'Promotional', 'Content'],
    connectedAgents: ['Sales Agent'],
  },
  {
    id: 'ks-8',
    name: 'Competitor Analysis',
    type: 'document',
    status: 'inactive',
    description: 'Competitor analysis and market research documents',
    lastSync: '1 week ago',
    syncFrequency: 'Monthly',
    documentCount: 12,
    size: '8.7 MB',
    tags: ['Research', 'Competitors', 'Market'],
    connectedAgents: ['Sales Agent'],
  },
];

export const knowledgeSourceTypes: KnowledgeSourceType[] = [
  {
    id: 'website',
    name: 'Website Crawler',
    description: 'Automatically crawl and index website content',
    icon: '🌐',
    features: [
      'Deep website crawling',
      'Sitemap support',
      'Content extraction',
      'Link following',
      'Robots.txt compliance'
    ],
    setupTime: '5 minutes',
  },
  {
    id: 'document',
    name: 'Document Upload',
    description: 'Upload and process various document formats',
    icon: '📄',
    features: [
      'Multiple format support',
      'OCR processing',
      'Text extraction',
      'Metadata parsing',
      'Version control'
    ],
    setupTime: '2 minutes',
    supportedFormats: ['PDF', 'DOCX', 'PPTX', 'TXT', 'CSV', 'XLSX'],
  },
  {
    id: 'database',
    name: 'Database Connection',
    description: 'Connect to databases and sync data',
    icon: '🗄️',
    features: [
      'SQL database support',
      'NoSQL database support',
      'Query optimization',
      'Incremental sync',
      'Data validation'
    ],
    setupTime: '10 minutes',
  },
  {
    id: 'api',
    name: 'API Integration',
    description: 'Connect to external APIs and services',
    icon: '🔌',
    features: [
      'REST API support',
      'GraphQL support',
      'Authentication',
      'Rate limiting',
      'Error handling'
    ],
    setupTime: '15 minutes',
  },
  {
    id: 'crm',
    name: 'CRM Integration',
    description: 'Connect to CRM systems and sync customer data',
    icon: '👥',
    features: [
      'Salesforce integration',
      'HubSpot integration',
      'Contact sync',
      'Lead management',
      'Deal tracking'
    ],
    setupTime: '20 minutes',
  },
  {
    id: 'knowledge-base',
    name: 'Knowledge Base',
    description: 'Connect to knowledge base systems',
    icon: '📚',
    features: [
      'Notion integration',
      'Confluence integration',
      'Article sync',
      'Category organization',
      'Search indexing'
    ],
    setupTime: '15 minutes',
  },
];

export const knowledgeSourceCategories = [
  'All Types',
  'Website',
  'Document',
  'Database',
  'API',
  'CRM',
  'Knowledge Base',
];

export const knowledgeSourceStatuses = [
  'All Status',
  'Active',
  'Syncing',
  'Error',
  'Inactive',
];

export const syncFrequencies = [
  'Real-time',
  'Every 5 minutes',
  'Every 15 minutes',
  'Every hour',
  'Every 4 hours',
  'Daily',
  'Weekly',
  'Monthly',
];

export const supportedFileFormats = [
  'PDF',
  'DOCX',
  'PPTX',
  'TXT',
  'CSV',
  'XLSX',
  'JSON',
  'XML',
  'HTML',
  'MD',
];

export const connectedAgents = [
  'Customer Support Bot',
  'Lead Qualification Agent',
  'HR Assistant',
  'Sales Agent',
  'Technical Support Bot',
  'Product Recommendation Agent',
  'Appointment Scheduler',
  'FAQ Bot',
]; 