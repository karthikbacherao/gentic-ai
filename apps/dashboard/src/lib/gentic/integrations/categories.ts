import { PHASE1_ADMIN_VENDORS } from '@/lib/gentic/integrations/vendor-meta';
import type { ConnectionListItem } from '@/lib/gentic/integrations/connection-dto';

export type IntegrationCategory = 'crm' | 'marketing' | 'ticketing' | 'api';

const CATEGORY_VENDORS: Record<IntegrationCategory, string[]> = {
  crm: ['hubspot', 'salesforce', 'leadsquared', 'zoho'],
  marketing: ['sendgrid', 'resend'],
  ticketing: ['askable'],
  api: ['google', 'calendly', 'cal_com', 'smtp', 'sendgrid', 'resend', 'salesforce'],
};

export function vendorsForCategory(category: IntegrationCategory): string[] {
  return CATEGORY_VENDORS[category];
}

export function filterConnectionsByCategory(
  connections: ConnectionListItem[],
  category: IntegrationCategory,
): ConnectionListItem[] {
  const allowed = new Set(vendorsForCategory(category));
  return connections.filter((c) => allowed.has(c.vendor));
}

export function categoryLabel(category: IntegrationCategory): string {
  switch (category) {
    case 'crm':
      return 'CRM';
    case 'marketing':
      return 'Marketing';
    case 'ticketing':
      return 'Ticketing';
    case 'api':
      return 'API & Workspace';
    default:
      return category;
  }
}

export function vendorLabel(vendorId: string): string {
  return PHASE1_ADMIN_VENDORS.find((v) => v.id === vendorId)?.label ?? vendorId;
}
