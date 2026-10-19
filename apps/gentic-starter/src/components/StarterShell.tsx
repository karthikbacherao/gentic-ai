'use client';

import * as React from 'react';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ListAltIcon from '@mui/icons-material/ListAlt';
import SettingsIcon from '@mui/icons-material/Settings';
import { DashboardLayout } from '@/components/ui';
import { starterNav } from '@/cms/starter';
import type { AuthUser } from '@/lib/auth/types';

type MenuIconId = 'dashboard' | 'list' | 'settings';

const icons: Record<MenuIconId, React.ReactNode> = {
  dashboard: <DashboardIcon />,
  list: <ListAltIcon />,
  settings: <SettingsIcon />,
};

function buildMenuItems() {
  return starterNav.sections.flatMap((section) =>
    section.items.map((item) => ({
      name: item.label,
      url: item.path,
      icon: icons[item.icon],
      section: section.label,
    })),
  );
}

export default function StarterShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user: AuthUser;
}) {
  const menuItems = React.useMemo(() => buildMenuItems(), []);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  return (
    <DashboardLayout
      menuItems={menuItems}
      logoHref="/"
      onLogout={handleLogout}
      userProfile={{
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
      }}
    >
      {children}
    </DashboardLayout>
  );
}
