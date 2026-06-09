"use client";

import * as React from 'react';
import { DashboardLayout } from '@repo/ui/layouts';
import {
  Dashboard,
  Storage,
  Settings as SettingsIcon,
  AddCircleOutline,
  Chat,
  AccountTree,
  Hub,
  Science,
  Psychology,
} from '@mui/icons-material';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CircularProgress, Box } from '@mui/material';
import { askableDashboardNav } from '@/cms/askable-dashboard';
import { AddWebsiteDialog } from '@/components/operator/AddWebsiteDialog';

type MenuItemType = {
  name: string;
  url: string;
  icon: React.ReactNode;
  section: string;
  children?: MenuItemType[];
  subItem?: boolean;
};

const navIcons: Record<string, React.ReactNode> = {
  overview: <Dashboard />,
  agents: <Chat />,
  'agent-create': <AddCircleOutline />,
  knowledge: <Storage />,
  workflows: <AccountTree />,
  playground: <Science />,
  integrations: <Hub />,
  skills: <Psychology />,
  settings: <SettingsIcon />,
};

const menuItems: MenuItemType[] = askableDashboardNav.sections.flatMap((section) => {
  const agentsItem = section.items.find((i) => i.id === 'agents');
  const createItem = section.items.find((i) => i.id === 'agent-create');
  const rest = section.items.filter((i) => i.id !== 'agents' && i.id !== 'agent-create');

  const items: MenuItemType[] = rest.map((item) => ({
    name: item.label,
    url: item.path,
    icon: navIcons[item.id] ?? <Dashboard />,
    section: section.label,
    subItem: 'subItem' in item && item.subItem ? true : undefined,
  }));

  if (agentsItem) {
    items.splice(1, 0, {
      name: agentsItem.label,
      url: agentsItem.path,
      icon: navIcons.agents,
      section: section.label,
      children: createItem
        ? [{
            name: createItem.label,
            url: createItem.path,
            icon: navIcons['agent-create'],
            section: section.label,
            subItem: true,
          }]
        : undefined,
    });
  }

  return items;
});

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout, tenants, switchTenant, refreshTenants } = useAuth();
  const router = useRouter();
  const [addWebsiteOpen, setAddWebsiteOpen] = React.useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  const showContent = !loading && !!user;

  // Side menu uses "Websites" cosmetically; values are still tenant ids under the hood.
  const websiteMenuOptions = (tenants.length > 0
    ? tenants
    : user
      ? [{ id: user.tenantId, label: user.tenantId, subtitle: 'Personal workspace' }]
      : []
  ).map((t) => ({
    id: t.id,
    url: t.label,
    subtitle: t.subtitle,
  }));

  return (
    <>
      <DashboardLayout
        /* @ts-ignore */
        menuItems={menuItems}
        debug={false}
        logoHref="/askable"
        websites={websiteMenuOptions}
        selectedWebsiteId={user?.tenantId}
        onSelectWebsite={(tenantId) => {
          if (tenantId === '__add__') return;
          void switchTenant(tenantId);
        }}
        onAddWebsite={() => setAddWebsiteOpen(true)}
        userProfile={user ? {
          name: user.name || 'User',
          email: user.email,
          role: user.role,
          tenantId: user.tenantId,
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

      <AddWebsiteDialog
        open={addWebsiteOpen}
        onClose={() => setAddWebsiteOpen(false)}
        onAdded={() => {
          void refreshTenants();
        }}
      />
    </>
  );
}
