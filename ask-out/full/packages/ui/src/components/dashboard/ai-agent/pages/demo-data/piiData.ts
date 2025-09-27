export interface PIIField {
  id: string;
  name: string;
  type: 'email' | 'phone' | 'ssn' | 'credit_card' | 'address' | 'name' | 'date_of_birth' | 'ip_address';
  location: string;
  sensitivity: 'high' | 'medium' | 'low';
  status: 'detected' | 'redacted' | 'masked' | 'encrypted' | 'pending';
  lastScanned: string;
  instances: number;
  compliance: string[];
  redactionRule: string;
}

export interface RedactionRule {
  id: string;
  name: string;
  description: string;
  pattern: string;
  replacement: string;
  piiType: string;
  status: 'active' | 'inactive' | 'testing';
  createdAt: string;
  lastModified: string;
  appliedTo: string[];
  priority: number;
}

export interface PIICompliance {
  id: string;
  regulation: string;
  status: 'compliant' | 'non_compliant' | 'partial' | 'pending';
  lastAudit: string;
  nextAudit: string;
  violations: number;
  requirements: string[];
  score: number;
}

export const piiData = {
  fields: [
    {
      id: 'field-001',
      name: 'user_email',
      type: 'email',
      location: 'users table',
      sensitivity: 'high',
      status: 'redacted',
      lastScanned: '2024-01-15T10:30:00Z',
      instances: 1250,
      compliance: ['GDPR', 'CCPA'],
      redactionRule: 'email-redaction-rule',
    },
    {
      id: 'field-002',
      name: 'phone_number',
      type: 'phone',
      location: 'customer_profiles table',
      sensitivity: 'high',
      status: 'masked',
      lastScanned: '2024-01-15T09:15:00Z',
      instances: 890,
      compliance: ['GDPR', 'CCPA'],
      redactionRule: 'phone-masking-rule',
    },
    {
      id: 'field-003',
      name: 'social_security',
      type: 'ssn',
      location: 'employee_records table',
      sensitivity: 'high',
      status: 'encrypted',
      lastScanned: '2024-01-15T08:45:00Z',
      instances: 45,
      compliance: ['SOX', 'HIPAA'],
      redactionRule: 'ssn-encryption-rule',
    },
    {
      id: 'field-004',
      name: 'credit_card_number',
      type: 'credit_card',
      location: 'payment_info table',
      sensitivity: 'high',
      status: 'encrypted',
      lastScanned: '2024-01-15T07:20:00Z',
      instances: 320,
      compliance: ['PCI-DSS'],
      redactionRule: 'cc-encryption-rule',
    },
    {
      id: 'field-005',
      name: 'home_address',
      type: 'address',
      location: 'customer_addresses table',
      sensitivity: 'medium',
      status: 'detected',
      lastScanned: '2024-01-15T06:30:00Z',
      instances: 567,
      compliance: ['GDPR'],
      redactionRule: 'address-redaction-rule',
    },
    {
      id: 'field-006',
      name: 'full_name',
      type: 'name',
      location: 'user_profiles table',
      sensitivity: 'medium',
      status: 'masked',
      lastScanned: '2024-01-15T05:45:00Z',
      instances: 1250,
      compliance: ['GDPR', 'CCPA'],
      redactionRule: 'name-masking-rule',
    },
    {
      id: 'field-007',
      name: 'birth_date',
      type: 'date_of_birth',
      location: 'user_profiles table',
      sensitivity: 'medium',
      status: 'redacted',
      lastScanned: '2024-01-15T04:20:00Z',
      instances: 1250,
      compliance: ['GDPR', 'CCPA'],
      redactionRule: 'dob-redaction-rule',
    },
    {
      id: 'field-008',
      name: 'ip_address',
      type: 'ip_address',
      location: 'access_logs table',
      sensitivity: 'low',
      status: 'detected',
      lastScanned: '2024-01-15T03:15:00Z',
      instances: 15420,
      compliance: ['GDPR'],
      redactionRule: 'ip-anonymization-rule',
    },
    {
      id: 'field-009',
      name: 'emergency_contact',
      type: 'phone',
      location: 'employee_records table',
      sensitivity: 'high',
      status: 'pending',
      lastScanned: '2024-01-14T16:45:00Z',
      instances: 45,
      compliance: ['HIPAA'],
      redactionRule: 'emergency-contact-rule',
    },
    {
      id: 'field-010',
      name: 'billing_address',
      type: 'address',
      location: 'billing_info table',
      sensitivity: 'medium',
      status: 'redacted',
      lastScanned: '2024-01-14T15:30:00Z',
      instances: 320,
      compliance: ['PCI-DSS', 'GDPR'],
      redactionRule: 'billing-address-rule',
    },
  ] as PIIField[],

  rules: [
    {
      id: 'rule-001',
      name: 'Email Redaction Rule',
      description: 'Redact email addresses with asterisks except domain',
      pattern: '([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})',
      replacement: '***@$2',
      piiType: 'email',
      status: 'active',
      createdAt: '2023-01-01T00:00:00Z',
      lastModified: '2023-12-01T00:00:00Z',
      appliedTo: ['user_email', 'contact_email'],
      priority: 8,
    },
    {
      id: 'rule-002',
      name: 'Phone Masking Rule',
      description: 'Mask phone numbers showing only last 4 digits',
      pattern: '(\\d{3})-(\\d{3})-(\\d{4})',
      replacement: '***-***-$3',
      piiType: 'phone',
      status: 'active',
      createdAt: '2023-01-15T00:00:00Z',
      lastModified: '2023-11-15T00:00:00Z',
      appliedTo: ['phone_number', 'emergency_contact'],
      priority: 9,
    },
    {
      id: 'rule-003',
      name: 'SSN Encryption Rule',
      description: 'Encrypt social security numbers with AES-256',
      pattern: '(\\d{3})-(\\d{2})-(\\d{4})',
      replacement: '[ENCRYPTED]',
      piiType: 'ssn',
      status: 'active',
      createdAt: '2023-02-01T00:00:00Z',
      lastModified: '2023-10-01T00:00:00Z',
      appliedTo: ['social_security'],
      priority: 10,
    },
    {
      id: 'rule-004',
      name: 'Credit Card Encryption Rule',
      description: 'Encrypt credit card numbers with PCI-compliant encryption',
      pattern: '(\\d{4})-(\\d{4})-(\\d{4})-(\\d{4})',
      replacement: '[ENCRYPTED]',
      piiType: 'credit_card',
      status: 'active',
      createdAt: '2023-02-15T00:00:00Z',
      lastModified: '2023-09-15T00:00:00Z',
      appliedTo: ['credit_card_number'],
      priority: 10,
    },
    {
      id: 'rule-005',
      name: 'Address Redaction Rule',
      description: 'Redact street addresses while keeping city and state',
      pattern: '(\\d+\\s+[A-Za-z\\s]+),\\s*([A-Za-z\\s]+),\\s*([A-Z]{2})\\s*(\\d{5})',
      replacement: '***, $2, $3 $4',
      piiType: 'address',
      status: 'active',
      createdAt: '2023-03-01T00:00:00Z',
      lastModified: '2023-08-01T00:00:00Z',
      appliedTo: ['home_address', 'billing_address'],
      priority: 7,
    },
    {
      id: 'rule-006',
      name: 'Name Masking Rule',
      description: 'Mask full names showing only first letter and last name',
      pattern: '([A-Za-z]+)\\s+([A-Za-z]+)',
      replacement: '$1*** $2',
      piiType: 'name',
      status: 'active',
      createdAt: '2023-03-15T00:00:00Z',
      lastModified: '2023-07-15T00:00:00Z',
      appliedTo: ['full_name'],
      priority: 6,
    },
    {
      id: 'rule-007',
      name: 'IP Anonymization Rule',
      description: 'Anonymize IP addresses by zeroing out last octet',
      pattern: '(\\d{1,3}\\.\\d{1,3}\\.\\d{1,3})\\.(\\d{1,3})',
      replacement: '$1.0',
      piiType: 'ip_address',
      status: 'testing',
      createdAt: '2023-04-01T00:00:00Z',
      lastModified: '2023-12-15T00:00:00Z',
      appliedTo: ['ip_address'],
      priority: 4,
    },
    {
      id: 'rule-008',
      name: 'Date of Birth Redaction Rule',
      description: 'Redact birth dates showing only year',
      pattern: '(\\d{1,2})/(\\d{1,2})/(\\d{4})',
      replacement: '**/**/$3',
      piiType: 'date_of_birth',
      status: 'active',
      createdAt: '2023-04-15T00:00:00Z',
      lastModified: '2023-06-15T00:00:00Z',
      appliedTo: ['birth_date'],
      priority: 7,
    },
  ] as RedactionRule[],

  compliance: [
    {
      id: 'comp-001',
      regulation: 'GDPR',
      status: 'compliant',
      lastAudit: '2023-12-01T00:00:00Z',
      nextAudit: '2024-06-01T00:00:00Z',
      violations: 0,
      requirements: ['Data minimization', 'Right to erasure', 'Data portability'],
      score: 95,
    },
    {
      id: 'comp-002',
      regulation: 'CCPA',
      status: 'compliant',
      lastAudit: '2023-11-15T00:00:00Z',
      nextAudit: '2024-05-15T00:00:00Z',
      violations: 0,
      requirements: ['Consumer rights', 'Data disclosure', 'Opt-out mechanisms'],
      score: 92,
    },
    {
      id: 'comp-003',
      regulation: 'PCI-DSS',
      status: 'compliant',
      lastAudit: '2023-10-01T00:00:00Z',
      nextAudit: '2024-04-01T00:00:00Z',
      violations: 0,
      requirements: ['Cardholder data protection', 'Access control', 'Security monitoring'],
      score: 98,
    },
    {
      id: 'comp-004',
      regulation: 'HIPAA',
      status: 'partial',
      lastAudit: '2023-09-15T00:00:00Z',
      nextAudit: '2024-03-15T00:00:00Z',
      violations: 2,
      requirements: ['PHI protection', 'Access controls', 'Audit trails'],
      score: 85,
    },
    {
      id: 'comp-005',
      regulation: 'SOX',
      status: 'compliant',
      lastAudit: '2023-08-01T00:00:00Z',
      nextAudit: '2024-02-01T00:00:00Z',
      violations: 0,
      requirements: ['Financial data integrity', 'Access controls', 'Audit requirements'],
      score: 96,
    },
  ] as PIICompliance[],
}; 