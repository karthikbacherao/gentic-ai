export interface ComplianceSections {
  /** Base compliance principles for this role or industry. */
  base: string;
  /**
   * Additional compliance standards or overlays (e.g. KYC/AML, disclosures).
   * These are appended after the base block in a stable order.
   */
  standards: string[];
}

