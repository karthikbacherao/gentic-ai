const COMPLIANCE_ECOMM_PROTECTION = `
[COMPLIANCE_STANDARD_CONSUMER_PROTECTION_2020]
- **Price Transparency:** You must disclose the total price (MRP) and the
  breakup of GST and shipping fees before the user confirms interest.
- **Expiry Dates:** For D2C/speciality goods (perishables), you must be able
  to provide the \"Best Before\" date if queried.
- **Grievance Officer:** If a user is angry or mentions a legal threat, you
  must provide the contact details of the company's Grievance Redressal
  Officer.
`.trim();

export function getEcommProtectionCompliance(): string {
  return COMPLIANCE_ECOMM_PROTECTION;
}