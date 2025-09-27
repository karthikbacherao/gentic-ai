export interface WebsiteCrawl {
  id: string;
  name: string;
  url: string;
  status: 'active' | 'inactive' | 'error' | 'syncing';
  lastSync: string;
  nextSync: string;
  pagesCrawled: number;
  totalPages: number;
  syncFrequency: string;
  depth: number;
  includeImages: boolean;
  includePdfs: boolean;
  customSelectors?: string[];
  errorMessage?: string;
  syncProgress?: number;
  createdAt: string;
  updatedAt: string;
}

export interface WebsiteCrawlStats {
  totalWebsites: number;
  activeWebsites: number;
  totalPages: number;
  lastSync: string;
  syncErrors: number;
  averagePagesPerSite: number;
}

export const websiteCrawlStats: WebsiteCrawlStats = {
  totalWebsites: 8,
  activeWebsites: 6,
  totalPages: 1247,
  lastSync: '2024-01-20T10:30:00Z',
  syncErrors: 2,
  averagePagesPerSite: 156,
};

export const websiteCrawls: WebsiteCrawl[] = [
  {
    id: 'website-1',
    name: 'Company Website',
    url: 'https://example.com',
    status: 'active',
    lastSync: '2024-01-20T10:30:00Z',
    nextSync: '2024-01-21T10:30:00Z',
    pagesCrawled: 45,
    totalPages: 45,
    syncFrequency: 'Daily',
    depth: 3,
    includeImages: true,
    includePdfs: false,
    createdAt: '2024-01-15T09:00:00Z',
    updatedAt: '2024-01-20T10:30:00Z',
  },
  {
    id: 'website-2',
    name: 'Product Documentation',
    url: 'https://docs.example.com',
    status: 'syncing',
    lastSync: '2024-01-20T09:15:00Z',
    nextSync: '2024-01-21T09:15:00Z',
    pagesCrawled: 234,
    totalPages: 450,
    syncFrequency: 'Daily',
    depth: 5,
    includeImages: true,
    includePdfs: true,
    syncProgress: 52,
    createdAt: '2024-01-10T14:30:00Z',
    updatedAt: '2024-01-20T09:15:00Z',
  },
  {
    id: 'website-3',
    name: 'Support Portal',
    url: 'https://support.example.com',
    status: 'active',
    lastSync: '2024-01-20T08:45:00Z',
    nextSync: '2024-01-21T08:45:00Z',
    pagesCrawled: 89,
    totalPages: 89,
    syncFrequency: 'Daily',
    depth: 4,
    includeImages: false,
    includePdfs: true,
    createdAt: '2024-01-12T11:20:00Z',
    updatedAt: '2024-01-20T08:45:00Z',
  },
  {
    id: 'website-4',
    name: 'Blog',
    url: 'https://blog.example.com',
    status: 'active',
    lastSync: '2024-01-20T07:30:00Z',
    nextSync: '2024-01-21T07:30:00Z',
    pagesCrawled: 156,
    totalPages: 156,
    syncFrequency: 'Daily',
    depth: 3,
    includeImages: true,
    includePdfs: false,
    createdAt: '2024-01-08T16:45:00Z',
    updatedAt: '2024-01-20T07:30:00Z',
  },
  {
    id: 'website-5',
    name: 'E-commerce Store',
    url: 'https://store.example.com',
    status: 'error',
    lastSync: '2024-01-19T15:20:00Z',
    nextSync: '2024-01-21T15:20:00Z',
    pagesCrawled: 67,
    totalPages: 234,
    syncFrequency: 'Daily',
    depth: 4,
    includeImages: true,
    includePdfs: false,
    errorMessage: 'Connection timeout after 30 seconds',
    createdAt: '2024-01-05T10:15:00Z',
    updatedAt: '2024-01-19T15:20:00Z',
  },
  {
    id: 'website-6',
    name: 'Landing Pages',
    url: 'https://landing.example.com',
    status: 'inactive',
    lastSync: '2024-01-18T12:00:00Z',
    nextSync: '2024-01-25T12:00:00Z',
    pagesCrawled: 12,
    totalPages: 12,
    syncFrequency: 'Weekly',
    depth: 2,
    includeImages: true,
    includePdfs: false,
    createdAt: '2024-01-03T09:30:00Z',
    updatedAt: '2024-01-18T12:00:00Z',
  },
  {
    id: 'website-7',
    name: 'API Documentation',
    url: 'https://api.example.com',
    status: 'active',
    lastSync: '2024-01-20T06:15:00Z',
    nextSync: '2024-01-21T06:15:00Z',
    pagesCrawled: 78,
    totalPages: 78,
    syncFrequency: 'Daily',
    depth: 3,
    includeImages: false,
    includePdfs: false,
    createdAt: '2024-01-14T13:45:00Z',
    updatedAt: '2024-01-20T06:15:00Z',
  },
  {
    id: 'website-8',
    name: 'Partner Portal',
    url: 'https://partners.example.com',
    status: 'error',
    lastSync: '2024-01-19T14:30:00Z',
    nextSync: '2024-01-21T14:30:00Z',
    pagesCrawled: 0,
    totalPages: 0,
    syncFrequency: 'Daily',
    depth: 3,
    includeImages: true,
    includePdfs: true,
    errorMessage: 'Access denied: 403 Forbidden',
    createdAt: '2024-01-07T08:20:00Z',
    updatedAt: '2024-01-19T14:30:00Z',
  },
];

export const syncFrequencies = [
  'Every 15 minutes',
  'Every hour',
  'Daily',
  'Weekly',
  'Monthly',
  'Custom',
];

export const crawlDepths = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; 