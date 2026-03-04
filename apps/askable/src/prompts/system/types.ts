export interface AgentPromptContext {
  role?: string; // e.g. 'customer_support', 'sales'
  industry?: string; // e.g. 'indian_real_estate', 'bfsi', 'e_commerce'
  category?: string; // e.g. 'residential', 'wealth_management'
  agentType?: 'website' | 'phone_call';
  valueSettings?: string[]; // e.g. ['south_indian', 'aggressive']
  persona?: string[]; // e.g. ['cheerful', 'kind']
  tenantId?: string;
  userId?: string;
  /**
   * Whether to include the Compliance section in the System prompt.
   * Defaults to false when unset.
   */
  complianceEnabled?: boolean;
  /**
   * Optional allow-list of compliance standard IDs to include when
   * complianceEnabled is true. IDs are the bracketed headers from
   * compliance prompt files, e.g. 'COMPLIANCE_STANDARD_DPDP_2023'.
   * If empty or undefined, all available standards are included.
   */
  enabledComplianceStandards?: string[];
}

export interface PromptSection {
  sectionId: string;
  content: string;
}

