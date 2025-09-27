// @ts-nocheck
'use client';

import React, { createContext, useContext, ReactNode } from 'react';

export type UserRole = 'Ops Manager' | 'Supervisor' | 'Virtual Agent Manager' | 'IT/Dev';

interface UserContextType {
  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  hasPermission: (permission: string) => boolean;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

interface UserProviderProps {
  children: ReactNode;
  initialRole?: UserRole;
}

export const UserProvider: React.FC<UserProviderProps> = ({ 
  children, 
  initialRole = 'Ops Manager' 
}) => {
  const [userRole, setUserRole] = React.useState<UserRole>(initialRole);

  const hasPermission = (permission: string): boolean => {
    // Define permission mappings for each role
    const rolePermissions: Record<UserRole, string[]> = {
      'Ops Manager': [
        'view_containment_rate',
        'view_resolution_rate', 
        'view_csat',
        'view_cost_savings',
        'view_total_interactions',
        'view_agent_health',
        'view_escalation_queue',
        'view_interaction_volume'
      ],
      'Supervisor': [
        'view_containment_rate',
        'view_resolution_rate',
        'view_csat', 
        'view_total_interactions',
        'view_active_conversations',
        'view_escalation_queue',
        'view_interaction_volume',
        'view_sentiment_analysis',
        'view_agent_scorecards'
      ],
      'Virtual Agent Manager': [
        'view_resolution_rate',
        'view_total_interactions',
        'view_active_conversations',
        'view_agent_health',
        'view_interaction_volume',
        'view_intent_performance',
        'view_conversation_logs',
        'view_agent_scorecards'
      ],
      'IT/Dev': [
        'view_agent_health',
        'view_interaction_volume'
      ]
    };

    return rolePermissions[userRole]?.includes(permission) || false;
  };

  const value: UserContextType = {
    userRole,
    setUserRole,
    hasPermission,
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

export default UserContext; 