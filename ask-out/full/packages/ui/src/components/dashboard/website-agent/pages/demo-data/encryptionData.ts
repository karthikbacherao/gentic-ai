export interface EncryptionKey {
  id: string;
  name: string;
  type: 'aes-256' | 'rsa-2048' | 'rsa-4096' | 'ecc-p256' | 'ecc-p384';
  status: 'active' | 'inactive' | 'expired' | 'compromised';
  algorithm: string;
  keySize: number;
  createdAt: string;
  expiresAt: string;
  lastRotated: string;
  usage: string[];
  rotationPolicy: string;
}

export interface EncryptionPolicy {
  id: string;
  name: string;
  description: string;
  dataType: 'pii' | 'financial' | 'healthcare' | 'general' | 'sensitive';
  algorithm: string;
  keySize: number;
  status: 'enabled' | 'disabled' | 'pending';
  createdAt: string;
  lastModified: string;
  appliedTo: string[];
}

export interface EncryptionStatus {
  id: string;
  dataType: string;
  location: string;
  algorithm: string;
  keySize: number;
  status: 'encrypted' | 'unencrypted' | 'partially_encrypted' | 'error';
  lastEncrypted: string;
  keyUsed: string;
  compliance: string[];
}

export const encryptionData = {
  keys: [
    {
      id: 'key-001',
      name: 'Primary-AES-256',
      type: 'aes-256',
      status: 'active',
      algorithm: 'AES-256-GCM',
      keySize: 256,
      createdAt: '2023-01-01T00:00:00Z',
      expiresAt: '2024-12-31T23:59:59Z',
      lastRotated: '2023-10-15T00:00:00Z',
      usage: ['data-at-rest', 'data-in-transit'],
      rotationPolicy: '90 days',
    },
    {
      id: 'key-002',
      name: 'RSA-2048-Signing',
      type: 'rsa-2048',
      status: 'active',
      algorithm: 'RSA-PSS',
      keySize: 2048,
      createdAt: '2023-02-15T00:00:00Z',
      expiresAt: '2025-02-15T23:59:59Z',
      lastRotated: '2023-11-20T00:00:00Z',
      usage: ['digital-signatures', 'key-exchange'],
      rotationPolicy: '180 days',
    },
    {
      id: 'key-003',
      name: 'ECC-P256-API',
      type: 'ecc-p256',
      status: 'active',
      algorithm: 'ECDSA',
      keySize: 256,
      createdAt: '2023-03-10T00:00:00Z',
      expiresAt: '2024-09-10T23:59:59Z',
      lastRotated: '2023-12-05T00:00:00Z',
      usage: ['api-authentication', 'tls'],
      rotationPolicy: '120 days',
    },
    {
      id: 'key-004',
      name: 'Backup-AES-256',
      type: 'aes-256',
      status: 'inactive',
      algorithm: 'AES-256-CBC',
      keySize: 256,
      createdAt: '2023-04-20T00:00:00Z',
      expiresAt: '2024-10-20T23:59:59Z',
      lastRotated: '2023-09-30T00:00:00Z',
      usage: ['backup-encryption'],
      rotationPolicy: '90 days',
    },
    {
      id: 'key-005',
      name: 'RSA-4096-HSM',
      type: 'rsa-4096',
      status: 'active',
      algorithm: 'RSA-OAEP',
      keySize: 4096,
      createdAt: '2023-05-05T00:00:00Z',
      expiresAt: '2026-05-05T23:59:59Z',
      lastRotated: '2023-12-15T00:00:00Z',
      usage: ['hsm-operations', 'key-wrapping'],
      rotationPolicy: '365 days',
    },
    {
      id: 'key-006',
      name: 'ECC-P384-Crypto',
      type: 'ecc-p384',
      status: 'active',
      algorithm: 'ECDH',
      keySize: 384,
      createdAt: '2023-06-12T00:00:00Z',
      expiresAt: '2024-12-12T23:59:59Z',
      lastRotated: '2023-11-28T00:00:00Z',
      usage: ['key-agreement', 'tls'],
      rotationPolicy: '150 days',
    },
    {
      id: 'key-007',
      name: 'Legacy-RSA-2048',
      type: 'rsa-2048',
      status: 'expired',
      algorithm: 'RSA-PKCS1',
      keySize: 2048,
      createdAt: '2022-08-15T00:00:00Z',
      expiresAt: '2023-08-15T23:59:59Z',
      lastRotated: '2023-02-15T00:00:00Z',
      usage: ['legacy-systems'],
      rotationPolicy: '180 days',
    },
    {
      id: 'key-008',
      name: 'Test-AES-256',
      type: 'aes-256',
      status: 'compromised',
      algorithm: 'AES-256-GCM',
      keySize: 256,
      createdAt: '2023-07-01T00:00:00Z',
      expiresAt: '2024-01-01T23:59:59Z',
      lastRotated: '2023-10-01T00:00:00Z',
      usage: ['testing'],
      rotationPolicy: '30 days',
    },
  ] as EncryptionKey[],

  policies: [
    {
      id: 'policy-001',
      name: 'PII Data Encryption',
      description: 'Encrypt all personally identifiable information with AES-256-GCM',
      dataType: 'pii',
      algorithm: 'AES-256-GCM',
      keySize: 256,
      status: 'enabled',
      createdAt: '2023-01-01T00:00:00Z',
      lastModified: '2023-12-01T00:00:00Z',
      appliedTo: ['user-profiles', 'customer-data', 'employee-records'],
    },
    {
      id: 'policy-002',
      name: 'Financial Data Protection',
      description: 'High-security encryption for financial transactions and billing data',
      dataType: 'financial',
      algorithm: 'AES-256-GCM',
      keySize: 256,
      status: 'enabled',
      createdAt: '2023-01-15T00:00:00Z',
      lastModified: '2023-11-15T00:00:00Z',
      appliedTo: ['payment-processing', 'billing-systems', 'financial-reports'],
    },
    {
      id: 'policy-003',
      name: 'Healthcare Data Compliance',
      description: 'HIPAA-compliant encryption for healthcare-related data',
      dataType: 'healthcare',
      algorithm: 'AES-256-GCM',
      keySize: 256,
      status: 'enabled',
      createdAt: '2023-02-01T00:00:00Z',
      lastModified: '2023-10-01T00:00:00Z',
      appliedTo: ['medical-records', 'health-insurance', 'clinical-data'],
    },
    {
      id: 'policy-004',
      name: 'General Data Encryption',
      description: 'Standard encryption for general business data',
      dataType: 'general',
      algorithm: 'AES-128-GCM',
      keySize: 128,
      status: 'enabled',
      createdAt: '2023-02-15T00:00:00Z',
      lastModified: '2023-09-15T00:00:00Z',
      appliedTo: ['internal-documents', 'marketing-data', 'analytics'],
    },
    {
      id: 'policy-005',
      name: 'Sensitive Data Protection',
      description: 'Enhanced encryption for sensitive business information',
      dataType: 'sensitive',
      algorithm: 'AES-256-GCM',
      keySize: 256,
      status: 'pending',
      createdAt: '2023-03-01T00:00:00Z',
      lastModified: '2023-12-15T00:00:00Z',
      appliedTo: ['intellectual-property', 'trade-secrets', 'strategic-plans'],
    },
  ] as EncryptionPolicy[],

  status: [
    {
      id: 'status-001',
      dataType: 'User Profiles',
      location: 'Database',
      algorithm: 'AES-256-GCM',
      keySize: 256,
      status: 'encrypted',
      lastEncrypted: '2024-01-15T10:30:00Z',
      keyUsed: 'Primary-AES-256',
      compliance: ['GDPR', 'CCPA'],
    },
    {
      id: 'status-002',
      dataType: 'Payment Data',
      location: 'Database',
      algorithm: 'AES-256-GCM',
      keySize: 256,
      status: 'encrypted',
      lastEncrypted: '2024-01-15T09:15:00Z',
      keyUsed: 'Primary-AES-256',
      compliance: ['PCI-DSS', 'SOX'],
    },
    {
      id: 'status-003',
      dataType: 'Analytics Data',
      location: 'Data Warehouse',
      algorithm: 'AES-128-GCM',
      keySize: 128,
      status: 'encrypted',
      lastEncrypted: '2024-01-15T08:45:00Z',
      keyUsed: 'Backup-AES-256',
      compliance: ['GDPR'],
    },
    {
      id: 'status-004',
      dataType: 'API Logs',
      location: 'Log Storage',
      algorithm: 'AES-256-GCM',
      keySize: 256,
      status: 'partially_encrypted',
      lastEncrypted: '2024-01-15T07:20:00Z',
      keyUsed: 'ECC-P256-API',
      compliance: ['GDPR'],
    },
    {
      id: 'status-005',
      dataType: 'Backup Files',
      location: 'Cloud Storage',
      algorithm: 'AES-256-CBC',
      keySize: 256,
      status: 'encrypted',
      lastEncrypted: '2024-01-15T06:30:00Z',
      keyUsed: 'Backup-AES-256',
      compliance: ['GDPR', 'CCPA'],
    },
    {
      id: 'status-006',
      dataType: 'Configuration Files',
      location: 'File System',
      algorithm: 'AES-256-GCM',
      keySize: 256,
      status: 'unencrypted',
      lastEncrypted: '2024-01-10T15:30:00Z',
      keyUsed: 'Primary-AES-256',
      compliance: ['SOX'],
    },
    {
      id: 'status-007',
      dataType: 'Session Data',
      location: 'Cache',
      algorithm: 'AES-256-GCM',
      keySize: 256,
      status: 'encrypted',
      lastEncrypted: '2024-01-15T11:00:00Z',
      keyUsed: 'Primary-AES-256',
      compliance: ['GDPR'],
    },
    {
      id: 'status-008',
      dataType: 'Temporary Files',
      location: 'Temp Storage',
      algorithm: 'AES-128-GCM',
      keySize: 128,
      status: 'error',
      lastEncrypted: '2024-01-14T16:45:00Z',
      keyUsed: 'Test-AES-256',
      compliance: ['GDPR'],
    },
    {
      id: 'status-009',
      dataType: 'Document Storage',
      location: 'Document DB',
      algorithm: 'AES-256-GCM',
      keySize: 256,
      status: 'encrypted',
      lastEncrypted: '2024-01-15T12:30:00Z',
      keyUsed: 'Primary-AES-256',
      compliance: ['GDPR', 'CCPA', 'SOX'],
    },
    {
      id: 'status-010',
      dataType: 'Email Content',
      location: 'Email Server',
      algorithm: 'AES-256-GCM',
      keySize: 256,
      status: 'partially_encrypted',
      lastEncrypted: '2024-01-15T13:15:00Z',
      keyUsed: 'Primary-AES-256',
      compliance: ['GDPR'],
    },
  ] as EncryptionStatus[],
}; 