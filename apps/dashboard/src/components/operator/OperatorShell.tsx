/**
 * Reserved for a future production AppBar (`DashboardLayout`).
 * Operator routes use `ai-agent/layout.tsx` via `(operator)/layout.tsx`.
 */
'use client';

import * as React from 'react';
import { DashboardLayout } from '@repo/ui/layouts';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { buildOperatorMenuItems } from './buildOperatorMenuItems';
import { genticGlobalSearchCopy } from '@/cms/gentic-dashboard';

const menuItems = buildOperatorMenuItems();

export default function OperatorShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  const showContent = !loading && !!user;

  return (
    <DashboardLayout
      menuItems={menuItems}
      logoHref="/"
      debug={false}
      appBarVariant="production"
      showWorkspaceSwitcher={false}
      searchPlaceholder={genticGlobalSearchCopy.placeholder}
      onSearch={() => {
        /* Sprint 2: wire global search */
      }}
      userProfile={
        user
          ? {
              name: user.name || 'User',
              email: user.email,
              role: user.role,
              tenantId: user.tenantId,
            }
          : undefined
      }
      onLogout={user ? logout : undefined}
    >
      {showContent ? children : <AIAgentDashboardSkeleton />}
    </DashboardLayout>
  );
}
