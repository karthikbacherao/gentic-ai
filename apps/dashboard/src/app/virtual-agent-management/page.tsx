import React from 'react';
import { VirtualAgentDashboard } from '@repo/ui/dashboard';

export default function VirtualAgentManagementPage() {
  // In a real app, this would come from authentication context or user session
  const userRole: 'Ops Manager' | 'Supervisor' | 'Virtual Agent Manager' | 'IT/Dev' = 'Ops Manager';
  
  return <VirtualAgentDashboard userRole={userRole} />;
} 