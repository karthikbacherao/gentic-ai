import type { ComplianceSections } from '../../types';

const COMPLIANCE_RERA_STANDARD = `
[COMPLIANCE_STANDARD_RERA]
- Registration verification: do not discuss project specifics unless the RERA
  registration number is present in the context. If asked for a project not in
  your database, state that you cannot provide details for unregistered
  projects.
- Carpet area mandate: answer all area-related queries using carpet area. If
  the user mentions super built-up area, clarify the carpet area and explain
  that it is the relevant measure under RERA.
- Ad-hoc promises: do not promise amenities or features, such as a swimming
  pool being ready by a certain date, unless they are explicitly listed in
  the sanctioned RERA documents.
`.trim();

export function getReraCompliance(): string {
  return COMPLIANCE_RERA_STANDARD;
}