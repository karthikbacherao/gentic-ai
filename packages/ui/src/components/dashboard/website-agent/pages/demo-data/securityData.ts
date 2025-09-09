export interface SecurityEvent {
  id: string;
  timestamp: string;
  eventType: 'authentication' | 'authorization' | 'data_access' | 'system_change' | 'threat_detected';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  source: string;
  user: string;
  ipAddress: string;
  status: 'resolved' | 'investigating' | 'open';
  assignedTo?: string;
}

export interface ComplianceCheck {
  id: string;
  name: string;
  category: 'gdpr' | 'ccpa' | 'hipaa' | 'sox' | 'pci_dss';
  status: 'compliant' | 'non_compliant' | 'pending' | 'exempt';
  lastChecked: string;
  nextCheck: string;
  description: string;
  riskLevel: 'low' | 'medium' | 'high';
  actions: string[];
}

export interface ThreatIntelligence {
  id: string;
  threatType: string;
  source: string;
  confidence: number;
  firstSeen: string;
  lastSeen: string;
  affectedSystems: string[];
  status: 'active' | 'mitigated' | 'false_positive';
}

export const securityData = {
  events: [
    {
      id: 'evt-001',
      timestamp: '2024-01-15T10:30:00Z',
      eventType: 'authentication',
      severity: 'medium',
      description: 'Multiple failed login attempts detected',
      source: 'Web Application',
      user: 'john.doe@company.com',
      ipAddress: '192.168.1.100',
      status: 'investigating',
      assignedTo: 'security-team',
    },
    {
      id: 'evt-002',
      timestamp: '2024-01-15T09:15:00Z',
      eventType: 'data_access',
      severity: 'high',
      description: 'Unauthorized access to customer data',
      source: 'Database',
      user: 'unknown',
      ipAddress: '203.45.67.89',
      status: 'open',
      assignedTo: 'incident-response',
    },
    {
      id: 'evt-003',
      timestamp: '2024-01-15T08:45:00Z',
      eventType: 'threat_detected',
      severity: 'critical',
      description: 'Malware signature detected in uploaded file',
      source: 'File Upload System',
      user: 'user123',
      ipAddress: '172.16.0.50',
      status: 'investigating',
      assignedTo: 'security-team',
    },
    {
      id: 'evt-004',
      timestamp: '2024-01-15T07:20:00Z',
      eventType: 'system_change',
      severity: 'low',
      description: 'Configuration change in firewall rules',
      source: 'Network Infrastructure',
      user: 'admin@company.com',
      ipAddress: '10.0.0.1',
      status: 'resolved',
    },
    {
      id: 'evt-005',
      timestamp: '2024-01-15T06:30:00Z',
      eventType: 'authorization',
      severity: 'medium',
      description: 'Privilege escalation attempt detected',
      source: 'Identity Management',
      user: 'jane.smith@company.com',
      ipAddress: '192.168.1.101',
      status: 'investigating',
      assignedTo: 'security-team',
    },
    {
      id: 'evt-006',
      timestamp: '2024-01-15T05:15:00Z',
      eventType: 'authentication',
      severity: 'low',
      description: 'Successful login from new device',
      source: 'Web Application',
      user: 'mike.wilson@company.com',
      ipAddress: '203.45.67.90',
      status: 'resolved',
    },
    {
      id: 'evt-007',
      timestamp: '2024-01-15T04:30:00Z',
      eventType: 'data_access',
      severity: 'high',
      description: 'Bulk data export initiated',
      source: 'CRM System',
      user: 'data-analyst@company.com',
      ipAddress: '192.168.1.102',
      status: 'investigating',
      assignedTo: 'data-protection',
    },
    {
      id: 'evt-008',
      timestamp: '2024-01-15T03:45:00Z',
      eventType: 'threat_detected',
      severity: 'critical',
      description: 'SQL injection attempt detected',
      source: 'Web Application',
      user: 'unknown',
      ipAddress: '203.45.67.91',
      status: 'open',
      assignedTo: 'incident-response',
    },
  ] as SecurityEvent[],

  compliance: [
    {
      id: 'comp-001',
      name: 'Data Encryption at Rest',
      category: 'gdpr',
      status: 'compliant',
      lastChecked: '2024-01-10T00:00:00Z',
      nextCheck: '2024-02-10T00:00:00Z',
      description: 'All customer data is encrypted using AES-256',
      riskLevel: 'low',
      actions: ['Monitor encryption keys', 'Review key rotation schedule'],
    },
    {
      id: 'comp-002',
      name: 'Data Retention Policy',
      category: 'ccpa',
      status: 'non_compliant',
      lastChecked: '2024-01-08T00:00:00Z',
      nextCheck: '2024-01-15T00:00:00Z',
      description: 'Data retention policy needs updating for CCPA compliance',
      riskLevel: 'high',
      actions: ['Update retention policy', 'Implement data deletion workflow'],
    },
    {
      id: 'comp-003',
      name: 'Access Control Review',
      category: 'hipaa',
      status: 'pending',
      lastChecked: '2024-01-05T00:00:00Z',
      nextCheck: '2024-01-20T00:00:00Z',
      description: 'Quarterly access control review in progress',
      riskLevel: 'medium',
      actions: ['Complete user access review', 'Update access permissions'],
    },
    {
      id: 'comp-004',
      name: 'Audit Log Configuration',
      category: 'sox',
      status: 'compliant',
      lastChecked: '2024-01-12T00:00:00Z',
      nextCheck: '2024-02-12T00:00:00Z',
      description: 'All financial systems have audit logging enabled',
      riskLevel: 'low',
      actions: ['Monitor log retention', 'Review audit reports'],
    },
    {
      id: 'comp-005',
      name: 'Payment Card Data Handling',
      category: 'pci_dss',
      status: 'compliant',
      lastChecked: '2024-01-14T00:00:00Z',
      nextCheck: '2024-02-14T00:00:00Z',
      description: 'PCI DSS requirements fully implemented',
      riskLevel: 'low',
      actions: ['Monitor card data access', 'Review security controls'],
    },
    {
      id: 'comp-006',
      name: 'Data Breach Notification',
      category: 'gdpr',
      status: 'exempt',
      lastChecked: '2024-01-01T00:00:00Z',
      nextCheck: '2024-04-01T00:00:00Z',
      description: 'No data breaches reported in current period',
      riskLevel: 'low',
      actions: ['Monitor for potential breaches', 'Maintain incident response plan'],
    },
    {
      id: 'comp-007',
      name: 'Third-Party Risk Assessment',
      category: 'sox',
      status: 'non_compliant',
      lastChecked: '2024-01-03T00:00:00Z',
      nextCheck: '2024-01-18T00:00:00Z',
      description: 'Annual third-party risk assessment overdue',
      riskLevel: 'high',
      actions: ['Schedule risk assessment', 'Review vendor contracts'],
    },
    {
      id: 'comp-008',
      name: 'Data Subject Rights',
      category: 'ccpa',
      status: 'compliant',
      lastChecked: '2024-01-11T00:00:00Z',
      nextCheck: '2024-02-11T00:00:00Z',
      description: 'Data subject rights procedures implemented',
      riskLevel: 'medium',
      actions: ['Monitor request volume', 'Review response times'],
    },
  ] as ComplianceCheck[],

  threats: [
    {
      id: 'threat-001',
      threatType: 'Phishing Campaign',
      source: 'Email Security Gateway',
      confidence: 95,
      firstSeen: '2024-01-14T12:00:00Z',
      lastSeen: '2024-01-15T10:30:00Z',
      affectedSystems: ['Email System', 'User Workstations'],
      status: 'active',
    },
    {
      id: 'threat-002',
      threatType: 'Ransomware Variant',
      source: 'Endpoint Protection',
      confidence: 87,
      firstSeen: '2024-01-13T15:20:00Z',
      lastSeen: '2024-01-14T08:45:00Z',
      affectedSystems: ['File Server', 'Backup System'],
      status: 'mitigated',
    },
    {
      id: 'threat-003',
      threatType: 'DDoS Attack',
      source: 'Network Monitoring',
      confidence: 92,
      firstSeen: '2024-01-15T02:00:00Z',
      lastSeen: '2024-01-15T04:30:00Z',
      affectedSystems: ['Web Application', 'Load Balancer'],
      status: 'mitigated',
    },
    {
      id: 'threat-004',
      threatType: 'Insider Threat',
      source: 'User Behavior Analytics',
      confidence: 78,
      firstSeen: '2024-01-12T09:15:00Z',
      lastSeen: '2024-01-15T07:20:00Z',
      affectedSystems: ['CRM System', 'Database'],
      status: 'investigating',
    },
    {
      id: 'threat-005',
      threatType: 'SQL Injection',
      source: 'Web Application Firewall',
      confidence: 96,
      firstSeen: '2024-01-15T03:45:00Z',
      lastSeen: '2024-01-15T03:45:00Z',
      affectedSystems: ['Web Application', 'Database'],
      status: 'active',
    },
    {
      id: 'threat-006',
      threatType: 'Malware Download',
      source: 'URL Filtering',
      confidence: 82,
      firstSeen: '2024-01-14T16:30:00Z',
      lastSeen: '2024-01-14T16:30:00Z',
      affectedSystems: ['User Workstations'],
      status: 'false_positive',
    },
    {
      id: 'threat-007',
      threatType: 'Credential Stuffing',
      source: 'Authentication System',
      confidence: 89,
      firstSeen: '2024-01-15T10:30:00Z',
      lastSeen: '2024-01-15T10:30:00Z',
      affectedSystems: ['Web Application', 'SSO System'],
      status: 'active',
    },
    {
      id: 'threat-008',
      threatType: 'Data Exfiltration',
      source: 'Data Loss Prevention',
      confidence: 91,
      firstSeen: '2024-01-15T04:30:00Z',
      lastSeen: '2024-01-15T04:30:00Z',
      affectedSystems: ['CRM System', 'Email System'],
      status: 'investigating',
    },
  ] as ThreatIntelligence[],
}; 