/** Phase 1 vendors exposed in admin connection UI. */
export const PHASE1_ADMIN_VENDORS = [
  { id: `hubspot`, label: `HubSpot`, connectionKind: `crm` },
  { id: `salesforce`, label: `Salesforce`, connectionKind: `api` },
  { id: `sendgrid`, label: `SendGrid`, connectionKind: `api` },
  { id: `google`, label: `Google`, connectionKind: `workspace` },
  { id: `leadsquared`, label: `LeadSquared`, connectionKind: `crm` },
  { id: `zoho`, label: `Zoho`, connectionKind: `crm` },
  { id: `resend`, label: `Resend`, connectionKind: `api` },
  { id: `smtp`, label: `SMTP`, connectionKind: `smtp` },
  { id: `calendly`, label: `Calendly`, connectionKind: `api` },
  { id: `cal_com`, label: `Cal.com`, connectionKind: `api` },
  { id: `askable`, label: `Askable Telephony`, connectionKind: `telephony` },
] as const;

export function defaultConnectionKindForVendor(vendor: string): string {

  const row = PHASE1_ADMIN_VENDORS.find((v) => v.id === vendor);
  return row?.connectionKind ?? `api`;

}

export type ConnectionSecretFieldMeta = {
  label: string;
  rotateLabel: string;
  placeholder: string;
  helperText?: string;
  requiredError: string;
};

/** Admin write-only secret field copy (vendor-specific shape). */
export function connectionSecretFieldMeta(vendor: string): ConnectionSecretFieldMeta {

  if (vendor === `smtp`) {
    return {
      label: `SMTP config (JSON, write-only)`,
      rotateLabel: `New SMTP config (JSON)`,
      placeholder: `{"host":"smtp.example.com","port":587,"user":"...","pass":"...","secure":false}`,
      helperText: `JSON with host, port, user, pass; optional secure (boolean).`,
      requiredError: `SMTP config JSON is required`,
    };
  }

  return {
    label: `API key (write-only)`,
    rotateLabel: `New API key`,
    placeholder: ``,
    requiredError: `API key is required`,
  };

}
