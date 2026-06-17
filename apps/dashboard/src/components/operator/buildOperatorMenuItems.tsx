import * as React from 'react';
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
  Schedule,
} from '@mui/icons-material';
import { genticDashboardNav } from '@/cms/gentic-dashboard';

export type OperatorMenuItem = {
  name: string;
  url: string;
  icon: React.ReactNode;
  section: string;
  children?: OperatorMenuItem[];
  subItem?: boolean;
};

const navIcons: Record<string, React.ReactNode> = {
  overview: <Dashboard />,
  agents: <Chat />,
  'agent-create': <AddCircleOutline />,
  knowledge: <Storage />,
  workflows: <AccountTree />,
  schedules: <Schedule />,
  playground: <Science />,
  integrations: <Hub />,
  skills: <Psychology />,
  settings: <SettingsIcon />,
};

export function buildOperatorMenuItems(): OperatorMenuItem[] {
  return genticDashboardNav.sections.flatMap((section) => {
    const agentsItem = section.items.find((item) => item.id === 'agents');
    const createItem = section.items.find((item) => item.id === 'agent-create');
    const rest = section.items.filter((item) => item.id !== 'agents' && item.id !== 'agent-create');

    const items: OperatorMenuItem[] = rest.map((item) => ({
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
          ? [
              {
                name: createItem.label,
                url: createItem.path,
                icon: navIcons['agent-create'],
                section: section.label,
                subItem: true,
              },
            ]
          : undefined,
      });
    }

    return items;
  });
}
