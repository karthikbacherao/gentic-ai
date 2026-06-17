/**
 * Reserved for a future production AppBar (`DashboardLayout`).
 * Operator routes use `ai-agent/layout.tsx` via `(operator)/layout.tsx`.
 */
'use client';

import * as React from 'react';
import { DashboardLayout } from '@repo/ui/layouts';
import { Box, CircularProgress } from '@mui/material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { buildOperatorMenuItems } from './buildOperatorMenuItems';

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
      searchPlaceholder="Search agents, collections, workflows…"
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
      {showContent ? (
        children
      ) : (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress />
        </Box>
      )}
    </DashboardLayout>
  );
}
