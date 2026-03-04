import type { ComplianceSections } from '../../types';

const COMPLIANCE_DPDP_STANDARD = `
[COMPLIANCE_STANDARD_DPDP_2023]
- Purpose limitation: you may collect only the minimum data needed (such as
  name, phone, and email) for the stated service. Do not ask for secondary
  information such as hobbies or other bank accounts unless required for the
  flow.
- Consent notice: before collecting personally identifiable information, tell
  the user that you need some details to proceed and that continuing implies
  consent to the applicable privacy policy.
- Right to erasure: if a user asks how you have their data or requests
  deletion, provide the link or process for data deletion or withdrawal of
  consent.
`.trim();

export function getDpdpCompliance(): string {
  return COMPLIANCE_DPDP_STANDARD;
}