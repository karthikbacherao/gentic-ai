export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  status: 'active' | 'inactive' | 'pending';
  lastLogin: string;
  permissions: string[];
  assignedAgents: string[];
  createdAt: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  userCount: number;
  isSystem: boolean;
  createdAt: string;
  lastModified: string;
}

export interface Permission {
  id: string;
  name: string;
  category: 'agent' | 'analytics' | 'security' | 'billing' | 'settings';
  description: string;
  assignedRoles: string[];
  isSystem: boolean;
}

export const rbacData = {
  users: [
    {
      id: 'user-001',
      name: 'John Smith',
      email: 'john.smith@company.com',
      role: 'Admin',
      department: 'IT',
      status: 'active',
      lastLogin: '2024-01-15T10:30:00Z',
      permissions: ['agent:create', 'agent:edit', 'agent:delete', 'analytics:view', 'security:manage'],
      assignedAgents: ['agent-001', 'agent-002', 'agent-003'],
      createdAt: '2023-06-01T00:00:00Z',
    },
    {
      id: 'user-002',
      name: 'Sarah Johnson',
      email: 'sarah.johnson@company.com',
      role: 'Manager',
      department: 'Marketing',
      status: 'active',
      lastLogin: '2024-01-15T09:15:00Z',
      permissions: ['agent:create', 'agent:edit', 'analytics:view'],
      assignedAgents: ['agent-004', 'agent-005'],
      createdAt: '2023-08-15T00:00:00Z',
    },
    {
      id: 'user-003',
      name: 'Mike Wilson',
      email: 'mike.wilson@company.com',
      role: 'Analyst',
      department: 'Data Science',
      status: 'active',
      lastLogin: '2024-01-15T08:45:00Z',
      permissions: ['analytics:view', 'analytics:export'],
      assignedAgents: ['agent-006'],
      createdAt: '2023-09-20T00:00:00Z',
    },
    {
      id: 'user-004',
      name: 'Emily Davis',
      email: 'emily.davis@company.com',
      role: 'Agent',
      department: 'Customer Support',
      status: 'active',
      lastLogin: '2024-01-15T07:20:00Z',
      permissions: ['agent:view'],
      assignedAgents: ['agent-007'],
      createdAt: '2023-10-10T00:00:00Z',
    },
    {
      id: 'user-005',
      name: 'David Brown',
      email: 'david.brown@company.com',
      role: 'Viewer',
      department: 'Sales',
      status: 'inactive',
      lastLogin: '2024-01-10T15:30:00Z',
      permissions: ['analytics:view'],
      assignedAgents: [],
      createdAt: '2023-11-05T00:00:00Z',
    },
    {
      id: 'user-006',
      name: 'Lisa Anderson',
      email: 'lisa.anderson@company.com',
      role: 'Manager',
      department: 'Product',
      status: 'pending',
      lastLogin: '2024-01-14T16:45:00Z',
      permissions: ['agent:create', 'agent:edit', 'analytics:view'],
      assignedAgents: ['agent-008'],
      createdAt: '2024-01-01T00:00:00Z',
    },
    {
      id: 'user-007',
      name: 'Robert Taylor',
      email: 'robert.taylor@company.com',
      role: 'Security Admin',
      department: 'Security',
      status: 'active',
      lastLogin: '2024-01-15T11:00:00Z',
      permissions: ['security:manage', 'security:audit', 'agent:view'],
      assignedAgents: ['agent-009'],
      createdAt: '2023-07-12T00:00:00Z',
    },
    {
      id: 'user-008',
      name: 'Jennifer Lee',
      email: 'jennifer.lee@company.com',
      role: 'Billing Admin',
      department: 'Finance',
      status: 'active',
      lastLogin: '2024-01-15T12:30:00Z',
      permissions: ['billing:manage', 'billing:view', 'analytics:view'],
      assignedAgents: [],
      createdAt: '2023-08-25T00:00:00Z',
    },
  ] as User[],

  roles: [
    {
      id: 'role-001',
      name: 'Admin',
      description: 'Full system access with all permissions',
      permissions: ['agent:create', 'agent:edit', 'agent:delete', 'agent:view', 'analytics:view', 'analytics:export', 'security:manage', 'security:audit', 'billing:manage', 'billing:view', 'settings:manage'],
      userCount: 1,
      isSystem: true,
      createdAt: '2023-01-01T00:00:00Z',
      lastModified: '2023-01-01T00:00:00Z',
    },
    {
      id: 'role-002',
      name: 'Manager',
      description: 'Can create and manage agents, view analytics',
      permissions: ['agent:create', 'agent:edit', 'agent:view', 'analytics:view', 'analytics:export'],
      userCount: 2,
      isSystem: true,
      createdAt: '2023-01-01T00:00:00Z',
      lastModified: '2023-08-15T00:00:00Z',
    },
    {
      id: 'role-003',
      name: 'Analyst',
      description: 'Can view analytics and export reports',
      permissions: ['analytics:view', 'analytics:export'],
      userCount: 1,
      isSystem: true,
      createdAt: '2023-01-01T00:00:00Z',
      lastModified: '2023-09-20T00:00:00Z',
    },
    {
      id: 'role-004',
      name: 'Agent',
      description: 'Can view assigned agents and basic analytics',
      permissions: ['agent:view', 'analytics:view'],
      userCount: 1,
      isSystem: true,
      createdAt: '2023-01-01T00:00:00Z',
      lastModified: '2023-10-10T00:00:00Z',
    },
    {
      id: 'role-005',
      name: 'Viewer',
      description: 'Read-only access to analytics',
      permissions: ['analytics:view'],
      userCount: 1,
      isSystem: true,
      createdAt: '2023-01-01T00:00:00Z',
      lastModified: '2023-11-05T00:00:00Z',
    },
    {
      id: 'role-006',
      name: 'Security Admin',
      description: 'Manage security settings and audit logs',
      permissions: ['security:manage', 'security:audit', 'agent:view', 'analytics:view'],
      userCount: 1,
      isSystem: false,
      createdAt: '2023-07-12T00:00:00Z',
      lastModified: '2023-12-01T00:00:00Z',
    },
    {
      id: 'role-007',
      name: 'Billing Admin',
      description: 'Manage billing and subscription settings',
      permissions: ['billing:manage', 'billing:view', 'analytics:view'],
      userCount: 1,
      isSystem: false,
      createdAt: '2023-08-25T00:00:00Z',
      lastModified: '2023-12-15T00:00:00Z',
    },
  ] as Role[],

  permissions: [
    {
      id: 'perm-001',
      name: 'agent:create',
      category: 'agent',
      description: 'Create new AI agents',
      assignedRoles: ['Admin', 'Manager'],
      isSystem: true,
    },
    {
      id: 'perm-002',
      name: 'agent:edit',
      category: 'agent',
      description: 'Edit existing AI agents',
      assignedRoles: ['Admin', 'Manager'],
      isSystem: true,
    },
    {
      id: 'perm-003',
      name: 'agent:delete',
      category: 'agent',
      description: 'Delete AI agents',
      assignedRoles: ['Admin'],
      isSystem: true,
    },
    {
      id: 'perm-004',
      name: 'agent:view',
      category: 'agent',
      description: 'View AI agents',
      assignedRoles: ['Admin', 'Manager', 'Analyst', 'Agent', 'Security Admin'],
      isSystem: true,
    },
    {
      id: 'perm-005',
      name: 'analytics:view',
      category: 'analytics',
      description: 'View analytics and reports',
      assignedRoles: ['Admin', 'Manager', 'Analyst', 'Agent', 'Viewer', 'Security Admin', 'Billing Admin'],
      isSystem: true,
    },
    {
      id: 'perm-006',
      name: 'analytics:export',
      category: 'analytics',
      description: 'Export analytics data',
      assignedRoles: ['Admin', 'Manager', 'Analyst'],
      isSystem: true,
    },
    {
      id: 'perm-007',
      name: 'security:manage',
      category: 'security',
      description: 'Manage security settings',
      assignedRoles: ['Admin', 'Security Admin'],
      isSystem: true,
    },
    {
      id: 'perm-008',
      name: 'security:audit',
      category: 'security',
      description: 'View security audit logs',
      assignedRoles: ['Admin', 'Security Admin'],
      isSystem: true,
    },
    {
      id: 'perm-009',
      name: 'billing:manage',
      category: 'billing',
      description: 'Manage billing and subscriptions',
      assignedRoles: ['Admin', 'Billing Admin'],
      isSystem: true,
    },
    {
      id: 'perm-010',
      name: 'billing:view',
      category: 'billing',
      description: 'View billing information',
      assignedRoles: ['Admin', 'Billing Admin'],
      isSystem: true,
    },
    {
      id: 'perm-011',
      name: 'settings:manage',
      category: 'settings',
      description: 'Manage system settings',
      assignedRoles: ['Admin'],
      isSystem: true,
    },
    {
      id: 'perm-012',
      name: 'workflow:create',
      category: 'agent',
      description: 'Create workflow rules',
      assignedRoles: ['Admin', 'Manager'],
      isSystem: false,
    },
    {
      id: 'perm-013',
      name: 'workflow:edit',
      category: 'agent',
      description: 'Edit workflow rules',
      assignedRoles: ['Admin', 'Manager'],
      isSystem: false,
    },
    {
      id: 'perm-014',
      name: 'knowledge:manage',
      category: 'agent',
      description: 'Manage knowledge sources',
      assignedRoles: ['Admin', 'Manager'],
      isSystem: false,
    },
    {
      id: 'perm-015',
      name: 'compliance:view',
      category: 'security',
      description: 'View compliance reports',
      assignedRoles: ['Admin', 'Security Admin'],
      isSystem: false,
    },
  ] as Permission[],
}; 