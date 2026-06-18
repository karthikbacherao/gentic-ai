import { genticAgentCreateTemplates } from '@/cms/gentic-dashboard';

export type OperatorAgentTemplate = {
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
  type: string;
  status: string;
  configuration: Record<string, unknown>;
  knowledgeSourceIds: string[];
  workflowIds: string[];
};

export type OperatorTemplateStats = {
  totalTemplates: number;
  customTemplates: number;
  mostUsedTemplate: { name: string; usageCount: number };
  averageUsage: number;
};

const CATEGORY_LABELS: Record<string, string> = {
  support: 'Customer Support',
  qna: 'Education',
  receptionist: 'Hospitality',
  'customer-support': 'Customer Support',
  'lead-generation': 'Sales & Lead Generation',
  'hr-assistant': 'HR & Recruitment',
  'sales-agent': 'Sales & Lead Generation',
  'technical-support': 'Customer Support',
  'appointment-scheduler': 'Healthcare',
  'meeting-scheduler': 'Productivity',
  'real-estate': 'Real Estate',
  'site-visit-booking': 'Real Estate',
  'ecommerce-assistant': 'E-commerce',
  'education-assistant': 'Education',
};

const ICON_BY_TYPE: Record<string, string> = {
  support: 'support',
  qna: 'school',
  receptionist: 'support',
  'customer-support': 'support',
  'lead-generation': 'sales',
  'hr-assistant': 'hr',
  'sales-agent': 'sales',
  'technical-support': 'support',
  'appointment-scheduler': 'health',
  'meeting-scheduler': 'health',
  'real-estate': 'sales',
  'site-visit-booking': 'sales',
  'ecommerce-assistant': 'shopping',
  'education-assistant': 'school',
};

function mapCategory(typeOrCategory: string): string {
  return CATEGORY_LABELS[typeOrCategory] ?? 'Custom';
}

function mapIcon(type: string): string {
  return ICON_BY_TYPE[type] ?? 'support';
}

function defaultFeatures(type: string): string[] {
  const featureMap: Record<string, string[]> = {
    support: ['Knowledge retrieval', 'Escalation hooks', 'FAQ handling'],
    qna: ['Collection bindings', 'Follow-up prompts', 'Docs search'],
    receptionist: ['After-hours coverage', 'Call routing', 'FAQ handling'],
    'hr-assistant': ['Policy lookup', 'Onboarding guides', 'Benefits FAQ'],
    'lead-generation': ['Lead scoring', 'Discovery questions', 'CRM handoff hooks'],
    'real-estate': ['Listing search', 'Neighborhood FAQ', 'Viewing requests'],
    'meeting-scheduler': ['Availability checks', 'Calendar booking', 'Reminder follow-ups'],
    'site-visit-booking': ['Visit scheduling', 'Location capture', 'Confirmation messages'],
  };
  return featureMap[type] ?? ['Custom features'];
}

function defaultUseCases(type: string): string[] {
  const useCaseMap: Record<string, string[]> = {
    support: ['Support', 'Help desk', 'Small businesses'],
    qna: ['Website assistant', 'Docs search', 'Self-service'],
    receptionist: ['Front desk', 'Visitor intake', 'After-hours support'],
    'hr-assistant': ['HR help desk', 'Employee self-service', 'Onboarding'],
    'lead-generation': ['Inbound sales', 'Demo requests', 'Pipeline qualification'],
    'real-estate': ['Property inquiries', 'Buyer support', 'Rental assistance'],
    'meeting-scheduler': ['Sales demos', 'Consultation booking', 'Team meetings'],
    'site-visit-booking': ['Property tours', 'Facility walkthroughs', 'Field visit intake'],
  };
  return useCaseMap[type] ?? ['General purpose'];
}

function usageCountForAgent(type: string, status: string): number {
  const baseCounts: Record<string, number> = {
    support: 1250,
    qna: 520,
    receptionist: 980,
    'customer-support': 1250,
    'lead-generation': 890,
    'hr-assistant': 640,
    'real-estate': 720,
    'meeting-scheduler': 560,
    'site-visit-booking': 410,
  };
  const base = baseCounts[type] ?? 100;
  return Math.round(base * (status === 'active' ? 1 : 0.3));
}

export function mapCmsTemplates(): OperatorAgentTemplate[] {
  return genticAgentCreateTemplates.map((template) => ({
    id: template.id,
    name: template.name,
    description: template.description,
    category: mapCategory(template.category),
    icon: mapIcon(template.type),
    features: [...template.features],
    estimatedSetupTime: template.estimatedSetupTime,
    useCases: [...template.useCases],
    isCustom: false,
    createdBy: 'Gentic',
    createdAt: new Date().toISOString(),
    usageCount: usageCountForAgent(template.type, 'active'),
    type: template.type,
    status: template.status,
    configuration: { ...template.configuration },
    knowledgeSourceIds: [...template.knowledgeSourceIds],
    workflowIds: [...template.workflowIds],
  }));
}

export function mapAgentRecords(
  agents: Array<Record<string, unknown>>,
): OperatorAgentTemplate[] {
  return agents.map((agent) => {
    const type = String(agent.type ?? 'general');
    const status = String(agent.status ?? 'draft');
    const configuration = (agent.configuration as Record<string, unknown> | null) ?? {};

    return {
      id: `clone-${String(agent.id)}`,
      name: String(agent.name ?? 'Agent'),
      description:
        typeof configuration.description === 'string'
          ? configuration.description
          : `Based on ${String(agent.name ?? 'agent')}`,
      category: mapCategory(type),
      icon: mapIcon(type),
      features: defaultFeatures(type),
      estimatedSetupTime: '5 min',
      useCases: defaultUseCases(type),
      isCustom: true,
      createdBy: String(agent.userId ?? ''),
      createdAt: agent.createdAt
        ? new Date(String(agent.createdAt)).toISOString()
        : new Date().toISOString(),
      usageCount: usageCountForAgent(type, status),
      type,
      status,
      configuration,
      knowledgeSourceIds: (agent.knowledgeSourceIds as string[]) ?? [],
      workflowIds: [],
    };
  });
}

export function buildTemplateCategories(templates: OperatorAgentTemplate[]): string[] {
  const categories = ['All Categories'];
  templates.forEach((template) => {
    if (!categories.includes(template.category)) {
      categories.push(template.category);
    }
  });
  return categories;
}

export function buildTemplateStats(templates: OperatorAgentTemplate[]): OperatorTemplateStats {
  if (templates.length === 0) {
    return {
      totalTemplates: 0,
      customTemplates: 0,
      mostUsedTemplate: { name: 'No templates', usageCount: 0 },
      averageUsage: 0,
    };
  }

  const customTemplates = templates.filter((template) => template.isCustom).length;
  const mostUsedTemplate = templates.reduce((max, template) =>
    (template.usageCount ?? 0) > (max.usageCount ?? 0) ? template : max,
  );

  return {
    totalTemplates: templates.length,
    customTemplates,
    mostUsedTemplate: {
      name: mostUsedTemplate.name,
      usageCount: mostUsedTemplate.usageCount ?? 0,
    },
    averageUsage: Math.round(
      templates.reduce((sum, template) => sum + (template.usageCount ?? 0), 0) / templates.length,
    ),
  };
}
