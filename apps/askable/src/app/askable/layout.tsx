"use client";

import * as React from 'react';
import { DashboardLayout } from '@repo/ui/layouts';
import { Dashboard, Storage, Settings as SettingsIcon, AddCircleOutline, Chat } from '@mui/icons-material';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CircularProgress, Box } from '@mui/material';

type MenuItemType = {
  name: string;
  url: string;
  icon: React.ReactNode;
  section: string;
  children?: MenuItemType[];
  subItem?: boolean;
};

const menuItems: MenuItemType[] = [
  { name: 'Overview', url: '/askable', icon: <Dashboard />, section: 'Askable' },
  {
    name: 'Agent',
    url: '/askable/agent',
    icon: <Chat />,
    section: 'Askable',
    children: [
      { name: 'Create Agent', url: '/askable/agent/create', icon: <AddCircleOutline />, section: 'Askable', subItem: true },
    ],
  },
  { name: 'Knowledge Sources', url: '/askable/knowledge', icon: <Storage />, section: 'Askable' },
  {
    name: 'Integrations',
    url: '/askable/admin/integrations',
    icon: <Storage />,
    section: 'Askable',
  },
  { name: 'Settings', url: '/askable/settings', icon: <SettingsIcon />, section: 'Askable' },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  const showContent = !loading && !!user;

  return (
    <DashboardLayout 
			/* @ts-ignore */
      menuItems={menuItems} 
      debug={false}
      logoHref="/askable"
      userProfile={user ? {
        name: user.name || 'User',
        email: user.email,
        role: user.role,
        tenantId: user.tenantId
      } : undefined}
      onLogout={user ? logout : undefined}
    >
		{/* @ts-ignore */}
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


