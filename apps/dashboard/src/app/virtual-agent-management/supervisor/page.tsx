import React from 'react';
import { VirtualAgentDashboard } from '@repo/ui/dashboard';

export default function SupervisorDashboardPage() {
  // In a real app, this would come from authentication context or user session
  const userRole: 'Ops Manager' | 'Supervisor' | 'Virtual Agent Manager' | 'IT/Dev' = 'Supervisor';
  
  return <VirtualAgentDashboard userRole={userRole} />;
} 