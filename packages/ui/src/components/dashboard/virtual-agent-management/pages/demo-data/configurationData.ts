export interface GuidanceCard {
  id: string;
  title: string;
  triggerCondition: string;
  lastModified: string;
  content: string;
  triggerKeywords: string[];
}

export interface CallSummaryTemplate {
  id: string;
  name: string;
  template: string;
  isActive: boolean;
}

export interface NextBestActionRule {
  id: string;
  ruleName: string;
  condition: string;
  action: string;
  priority: number;
  isActive: boolean;
}

export interface ComplianceRule {
  id: string;
  keyword: string;
  category: string;
  severity: 'low' | 'medium' | 'high';
  isActive: boolean;
}

export interface AutoQACriteria {
  id: string;
  criteria: string;
  weight: number;
  category: string;
  isActive: boolean;
}

// Mock data
export const mockGuidanceCards: GuidanceCard[] = [
  {
    id: '1',
    title: 'Account Cancellation Retention',
    triggerCondition: 'Customer mentions cancellation',
    lastModified: '2024-01-15',
    content: 'When a customer mentions wanting to cancel their account, offer our retention package which includes 3 months of premium features at 50% off.',
    triggerKeywords: ['cancel', 'cancellation', 'close account', 'terminate']
  },
  {
    id: '2',
    title: 'Technical Issue Escalation',
    triggerCondition: 'Technical problem persists after basic troubleshooting',
    lastModified: '2024-01-10',
    content: 'If basic troubleshooting steps don\'t resolve the issue, escalate to Level 2 support and provide the customer with a reference number.',
    triggerKeywords: ['technical', 'not working', 'broken', 'error']
  },
  {
    id: '3',
    title: 'Billing Dispute Resolution',
    triggerCondition: 'Customer disputes a charge',
    lastModified: '2024-01-08',
    content: 'For billing disputes, first verify the charge details, then offer a one-time courtesy credit if the customer has a good payment history.',
    triggerKeywords: ['billing', 'charge', 'dispute', 'wrong amount']
  }
];

export const mockCallSummaryTemplates: CallSummaryTemplate[] = [
  {
    id: '1',
    name: 'Standard Resolution Template',
    template: `Customer: {{customer_name}}
Issue: {{issue}}
Resolution: {{resolution}}
Follow-up Required: {{follow_up}}
Agent: {{agent_name}}
Duration: {{call_duration}}`,
    isActive: true
  },
  {
    id: '2',
    name: 'Escalation Template',
    template: `Customer: {{customer_name}}
Issue: {{issue}}
Escalation Reason: {{escalation_reason}}
Assigned To: {{assigned_to}}
Priority: {{priority}}
Agent: {{agent_name}}`,
    isActive: false
  }
];

export const mockNextBestActionRules: NextBestActionRule[] = [
  {
    id: '1',
    ruleName: 'Retention Offer',
    condition: 'If intent is "cancel_account"',
    action: 'Suggest "retention_offer_card"',
    priority: 1,
    isActive: true
  },
  {
    id: '2',
    ruleName: 'Upsell Opportunity',
    condition: 'If customer shows interest in premium features',
    action: 'Suggest "premium_upgrade_card"',
    priority: 2,
    isActive: true
  },
  {
    id: '3',
    ruleName: 'Technical Escalation',
    condition: 'If issue complexity score > 7',
    action: 'Suggest "escalation_procedure"',
    priority: 3,
    isActive: true
  },
  {
    id: '4',
    ruleName: 'Payment Plan',
    condition: 'If customer mentions financial hardship',
    action: 'Suggest "payment_plan_options"',
    priority: 4,
    isActive: false
  }
];

export const mockComplianceRules: ComplianceRule[] = [
  {
    id: '1',
    keyword: 'call is recorded',
    category: 'Recording Disclosure',
    severity: 'high',
    isActive: true
  },
  {
    id: '2',
    keyword: 'personal information',
    category: 'Data Protection',
    severity: 'high',
    isActive: true
  },
  {
    id: '3',
    keyword: 'account number',
    category: 'Security',
    severity: 'medium',
    isActive: true
  },
  {
    id: '4',
    keyword: 'social security',
    category: 'PII Protection',
    severity: 'high',
    isActive: true
  },
  {
    id: '5',
    keyword: 'credit card',
    category: 'Payment Security',
    severity: 'medium',
    isActive: true
  }
];

export const mockAutoQACriteria: AutoQACriteria[] = [
  {
    id: '1',
    criteria: 'Used proper greeting',
    weight: 10,
    category: 'Professionalism',
    isActive: true
  },
  {
    id: '2',
    criteria: 'Identified customer issue correctly',
    weight: 15,
    category: 'Problem Solving',
    isActive: true
  },
  {
    id: '3',
    criteria: 'Provided accurate information',
    weight: 20,
    category: 'Accuracy',
    isActive: true
  },
  {
    id: '4',
    criteria: 'Followed compliance procedures',
    weight: 25,
    category: 'Compliance',
    isActive: true
  },
  {
    id: '5',
    criteria: 'Resolved issue completely',
    weight: 20,
    category: 'Resolution',
    isActive: true
  },
  {
    id: '6',
    criteria: 'Used appropriate closing',
    weight: 10,
    category: 'Professionalism',
    isActive: true
  }
];

// Mock API functions
export const fetchGuidanceCards = async (): Promise<GuidanceCard[]> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return mockGuidanceCards;
};

export const fetchCallSummaryTemplates = async (): Promise<CallSummaryTemplate[]> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  return mockCallSummaryTemplates;
};

export const fetchNextBestActionRules = async (): Promise<NextBestActionRule[]> => {
  await new Promise(resolve => setTimeout(resolve, 400));
  return mockNextBestActionRules;
};

export const fetchComplianceRules = async (): Promise<ComplianceRule[]> => {
  await new Promise(resolve => setTimeout(resolve, 200));
  return mockComplianceRules;
};

export const fetchAutoQACriteria = async (): Promise<AutoQACriteria[]> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  return mockAutoQACriteria;
}; 