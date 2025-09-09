import React from 'react';
import { VirtualAgentDashboard } from '@repo/ui/dashboard';

export default function ConfigurationPage() {
  const userRole: 'Ops Manager' | 'Supervisor' | 'Virtual Agent Manager' | 'IT/Dev' = 'Supervisor';
  return <VirtualAgentDashboard userRole={userRole} />;
} 