export interface AgentTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  features: string[];
  estimatedSetupTime: string;
  useCases: string[];
  isCustom?: boolean;
  createdBy?: string;
  createdAt?: string;
  usageCount?: number;
}

export interface TemplateCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  templateCount: number;
}

export const templateCategories: TemplateCategory[] = [
  {
    id: 'customer-support',
    name: 'Customer Support',
    description: 'Templates for handling customer inquiries and support',
    icon: 'support',
    templateCount: 5,
  },
  {
    id: 'sales-lead',
    name: 'Sales & Lead Generation',
    description: 'Templates for qualifying leads and driving sales',
    icon: 'sales',
    templateCount: 4,
  },
  {
    id: 'hr-recruitment',
    name: 'HR & Recruitment',
    description: 'Templates for HR processes and candidate screening',
    icon: 'hr',
    templateCount: 3,
  },
  {
    id: 'ecommerce',
    name: 'E-commerce',
    description: 'Templates for online stores and product assistance',
    icon: 'shopping',
    templateCount: 4,
  },
  {
    id: 'healthcare',
    name: 'Healthcare',
    description: 'Templates for medical practices and patient care',
    icon: 'health',
    templateCount: 3,
  },
  {
    id: 'education',
    name: 'Education',
    description: 'Templates for educational institutions and training',
    icon: 'school',
    templateCount: 2,
  },
];

export const agentTemplates: AgentTemplate[] = [
  {
    id: 'customer-support-basic',
    name: 'Basic Customer Support',
    description: 'A simple customer support agent for handling common inquiries',
    category: 'Customer Support',
    icon: 'support',
    features: ['FAQ handling', 'Ticket creation', 'Basic routing'],
    estimatedSetupTime: '15 minutes',
    useCases: ['Small businesses', 'Startups', 'Basic support needs'],
    usageCount: 1250,
  },
  {
    id: 'customer-support-advanced',
    name: 'Advanced Customer Support',
    description: 'Comprehensive support agent with escalation and integration',
    category: 'Customer Support',
    icon: 'support',
    features: ['Multi-language support', 'CRM integration', 'Escalation protocols', 'Analytics'],
    estimatedSetupTime: '45 minutes',
    useCases: ['Medium businesses', 'Multi-language support', 'CRM integration'],
    usageCount: 890,
  },
  {
    id: 'sales-qualifier',
    name: 'Lead Qualification',
    description: 'Intelligent lead qualification and scoring agent',
    category: 'Sales & Lead Generation',
    icon: 'sales',
    features: ['Lead scoring', 'BANT qualification', 'CRM integration', 'Follow-up scheduling'],
    estimatedSetupTime: '30 minutes',
    useCases: ['B2B companies', 'Sales teams', 'Lead generation'],
    usageCount: 756,
  },
  {
    id: 'sales-closer',
    name: 'Sales Closer',
    description: 'High-converting sales agent for closing deals',
    category: 'Sales & Lead Generation',
    icon: 'sales',
    features: ['Objection handling', 'Pricing negotiation', 'Contract generation', 'Payment processing'],
    estimatedSetupTime: '60 minutes',
    useCases: ['High-value sales', 'Complex products', 'Consultative selling'],
    usageCount: 432,
  },
  {
    id: 'hr-screener',
    name: 'Candidate Screener',
    description: 'Automated candidate screening and initial interviews',
    category: 'HR & Recruitment',
    icon: 'hr',
    features: ['Resume parsing', 'Skill assessment', 'Interview scheduling', 'ATS integration'],
    estimatedSetupTime: '40 minutes',
    useCases: ['Recruitment agencies', 'HR departments', 'High-volume hiring'],
    usageCount: 567,
  },
  {
    id: 'ecommerce-assistant',
    name: 'E-commerce Assistant',
    description: 'Product recommendations and order assistance',
    category: 'E-commerce',
    icon: 'shopping',
    features: ['Product recommendations', 'Order tracking', 'Return processing', 'Inventory checking'],
    estimatedSetupTime: '25 minutes',
    useCases: ['Online stores', 'Product catalogs', 'Customer service'],
    usageCount: 678,
  },
  {
    id: 'healthcare-appointment',
    name: 'Appointment Scheduler',
    description: 'Medical appointment booking and patient communication',
    category: 'Healthcare',
    icon: 'health',
    features: ['Appointment booking', 'Insurance verification', 'Reminders', 'HIPAA compliance'],
    estimatedSetupTime: '50 minutes',
    useCases: ['Medical practices', 'Dental offices', 'Healthcare providers'],
    usageCount: 234,
  },
  {
    id: 'education-advisor',
    name: 'Student Advisor',
    description: 'Course guidance and academic support',
    category: 'Education',
    icon: 'school',
    features: ['Course recommendations', 'Academic planning', 'Resource sharing', 'Progress tracking'],
    estimatedSetupTime: '35 minutes',
    useCases: ['Universities', 'Online learning platforms', 'Educational institutions'],
    usageCount: 189,
  },
  {
    id: 'custom-template-1',
    name: 'Custom Support Agent',
    description: 'Customized support agent for specific business needs',
    category: 'Customer Support',
    icon: 'support',
    features: ['Custom workflows', 'Brand-specific responses', 'Integration APIs'],
    estimatedSetupTime: '90 minutes',
    useCases: ['Custom implementations', 'Enterprise clients'],
    isCustom: true,
    createdBy: 'John Doe',
    createdAt: '2024-01-15',
    usageCount: 1,
  },
]; 