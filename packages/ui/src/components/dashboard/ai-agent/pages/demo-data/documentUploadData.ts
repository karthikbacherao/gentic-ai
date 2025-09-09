export interface UploadedDocument {
  id: string;
  name: string;
  originalName: string;
  type: 'pdf' | 'docx' | 'txt' | 'csv' | 'pptx' | 'xlsx';
  size: number;
  status: 'uploading' | 'processing' | 'completed' | 'error' | 'queued';
  uploadProgress?: number;
  processingProgress?: number;
  pages?: number;
  wordCount?: number;
  uploadedAt: string;
  processedAt?: string;
  errorMessage?: string;
  tags: string[];
  connectedAgents: string[];
  fileUrl?: string;
  thumbnailUrl?: string;
}

export interface DocumentUploadStats {
  totalDocuments: number;
  totalSize: number;
  processingQueue: number;
  completedToday: number;
  averageProcessingTime: number;
  supportedFormats: string[];
}

export const documentUploadStats: DocumentUploadStats = {
  totalDocuments: 24,
  totalSize: 156.7, // MB
  processingQueue: 2,
  completedToday: 5,
  averageProcessingTime: 2.3, // minutes
  supportedFormats: ['PDF', 'DOCX', 'TXT', 'CSV', 'PPTX', 'XLSX'],
};

export const uploadedDocuments: UploadedDocument[] = [
  {
    id: 'doc-1',
    name: 'Product Manual 2024',
    originalName: 'product-manual-2024.pdf',
    type: 'pdf',
    size: 12.5,
    status: 'completed',
    pages: 45,
    wordCount: 12500,
    uploadedAt: '2024-01-20T10:30:00Z',
    processedAt: '2024-01-20T10:32:30Z',
    tags: ['product', 'manual', '2024'],
    connectedAgents: ['Customer Support Agent', 'Sales Agent'],
    fileUrl: '/documents/product-manual-2024.pdf',
    thumbnailUrl: '/thumbnails/product-manual-2024.png',
  },
  {
    id: 'doc-2',
    name: 'FAQ Document',
    originalName: 'faq-document.docx',
    type: 'docx',
    size: 2.3,
    status: 'completed',
    pages: 8,
    wordCount: 3200,
    uploadedAt: '2024-01-20T09:15:00Z',
    processedAt: '2024-01-20T09:16:45Z',
    tags: ['faq', 'support'],
    connectedAgents: ['Customer Support Agent'],
    fileUrl: '/documents/faq-document.docx',
    thumbnailUrl: '/thumbnails/faq-document.png',
  },
  {
    id: 'doc-3',
    name: 'Pricing Sheet',
    originalName: 'pricing-sheet.xlsx',
    type: 'xlsx',
    size: 1.8,
    status: 'completed',
    pages: 3,
    wordCount: 850,
    uploadedAt: '2024-01-20T08:45:00Z',
    processedAt: '2024-01-20T08:46:20Z',
    tags: ['pricing', 'sales'],
    connectedAgents: ['Sales Agent'],
    fileUrl: '/documents/pricing-sheet.xlsx',
    thumbnailUrl: '/thumbnails/pricing-sheet.png',
  },
  {
    id: 'doc-4',
    name: 'Company Policies',
    originalName: 'company-policies.pdf',
    type: 'pdf',
    size: 8.7,
    status: 'processing',
    processingProgress: 65,
    uploadedAt: '2024-01-20T08:30:00Z',
    tags: ['policies', 'hr'],
    connectedAgents: ['HR Agent'],
    fileUrl: '/documents/company-policies.pdf',
  },
  {
    id: 'doc-5',
    name: 'Training Materials',
    originalName: 'training-materials.pptx',
    type: 'pptx',
    size: 15.2,
    status: 'uploading',
    uploadProgress: 75,
    uploadedAt: '2024-01-20T08:25:00Z',
    tags: ['training', 'materials'],
    connectedAgents: [],
  },
  {
    id: 'doc-6',
    name: 'Customer Data',
    originalName: 'customer-data.csv',
    type: 'csv',
    size: 0.8,
    status: 'completed',
    pages: 1,
    wordCount: 2500,
    uploadedAt: '2024-01-19T16:20:00Z',
    processedAt: '2024-01-19T16:21:10Z',
    tags: ['customer', 'data'],
    connectedAgents: ['Sales Agent', 'Analytics Agent'],
    fileUrl: '/documents/customer-data.csv',
    thumbnailUrl: '/thumbnails/customer-data.png',
  },
  {
    id: 'doc-7',
    name: 'Technical Specifications',
    originalName: 'tech-specs.pdf',
    type: 'pdf',
    size: 22.1,
    status: 'completed',
    pages: 67,
    wordCount: 18900,
    uploadedAt: '2024-01-19T14:10:00Z',
    processedAt: '2024-01-19T14:13:45Z',
    tags: ['technical', 'specifications'],
    connectedAgents: ['Technical Support Agent'],
    fileUrl: '/documents/tech-specs.pdf',
    thumbnailUrl: '/thumbnails/tech-specs.png',
  },
  {
    id: 'doc-8',
    name: 'Marketing Guidelines',
    originalName: 'marketing-guidelines.docx',
    type: 'docx',
    size: 4.2,
    status: 'error',
    uploadedAt: '2024-01-19T11:30:00Z',
    errorMessage: 'File corrupted during upload',
    tags: ['marketing', 'guidelines'],
    connectedAgents: [],
  },
  {
    id: 'doc-9',
    name: 'API Documentation',
    originalName: 'api-docs.txt',
    type: 'txt',
    size: 0.5,
    status: 'completed',
    pages: 1,
    wordCount: 1200,
    uploadedAt: '2024-01-19T10:15:00Z',
    processedAt: '2024-01-19T10:15:45Z',
    tags: ['api', 'documentation'],
    connectedAgents: ['Developer Support Agent'],
    fileUrl: '/documents/api-docs.txt',
    thumbnailUrl: '/thumbnails/api-docs.png',
  },
  {
    id: 'doc-10',
    name: 'Financial Report',
    originalName: 'financial-report-2023.pdf',
    type: 'pdf',
    size: 18.9,
    status: 'queued',
    uploadedAt: '2024-01-20T07:45:00Z',
    tags: ['financial', 'report', '2023'],
    connectedAgents: ['Finance Agent'],
  },
];

export const supportedFileTypes = [
  { type: 'pdf', name: 'PDF Document', maxSize: 50, icon: '📄' },
  { type: 'docx', name: 'Word Document', maxSize: 25, icon: '📝' },
  { type: 'txt', name: 'Text File', maxSize: 10, icon: '📄' },
  { type: 'csv', name: 'CSV File', maxSize: 5, icon: '📊' },
  { type: 'pptx', name: 'PowerPoint', maxSize: 30, icon: '📊' },
  { type: 'xlsx', name: 'Excel File', maxSize: 20, icon: '📈' },
];

export const documentTags = [
  'product', 'manual', 'faq', 'support', 'pricing', 'sales', 'policies', 'hr',
  'training', 'materials', 'customer', 'data', 'technical', 'specifications',
  'marketing', 'guidelines', 'api', 'documentation', 'financial', 'report',
]; 