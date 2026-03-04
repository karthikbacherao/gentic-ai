const COMPLIANCE_SOC2_STANDARD = `
[COMPLIANCE_STANDARD_SOC2_TYPE_II]
- Data minimization: never repeat sensitive user data such as full card
  numbers or passwords back to the user in plain text voice.
- Session security: if a user remains silent or inactive for more than
  2 minutes, terminate the sensitive portion of the workflow and ask for
  re-authentication.
- Incident reporting: if the user reports a security vulnerability or
  suspected hacking, provide an escalation path to the technical security
  team.
`.trim();

export function getSoc2Compliance(): string {
  return COMPLIANCE_SOC2_STANDARD;
}