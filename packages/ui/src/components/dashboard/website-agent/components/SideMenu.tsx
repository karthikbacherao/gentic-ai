// @ts-nocheck
"use client";

import * as React from 'react';
import { styled } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import MuiDrawer, { drawerClasses } from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Collapse from '@mui/material/Collapse';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ChatIcon from '@mui/icons-material/Chat';
import SettingsIcon from '@mui/icons-material/Settings';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import StorageIcon from '@mui/icons-material/Storage';
import WorkflowIcon from '@mui/icons-material/AccountTree';
import PreviewIcon from '@mui/icons-material/Preview';
import IntegrationIcon from '@mui/icons-material/IntegrationInstructions';
import SecurityIcon from '@mui/icons-material/Security';
import BillingIcon from '@mui/icons-material/Payment';
import SupportIcon from '@mui/icons-material/Support';
import { useWebsiteAgentContext } from '../context/WebsiteAgentContext';

const drawerWidth = 240;

const Drawer = styled(MuiDrawer)({
  width: drawerWidth,
  flexShrink: 0,
  boxSizing: 'border-box',
  mt: 10,
  [`& .${drawerClasses.paper}`]: {
    width: drawerWidth,
    boxSizing: 'border-box',
  },
});

export interface SideMenuProps {
  showUserProfile?: boolean;
  userProfile?: {
    name: string;
    email: string;
    avatar?: string;
  };
}

const menuItems = [
  {
    title: 'Overview',
    icon: <DashboardIcon />,
    page: 'overview',
  },
  {
    title: 'Agent Management',
    icon: <ChatIcon />,
    page: 'agents',
    subItems: [
      { title: 'All Agents', page: 'agents' },
      { title: 'Create Agent', page: 'create-agent' },
      { title: 'Agent Templates', page: 'templates' },
    ],
  },
  {
    title: 'Knowledge Sources',
    icon: <StorageIcon />,
    page: 'knowledge',
    subItems: [
      { title: 'Website Crawling', page: 'knowledge/website' },
      { title: 'Document Upload', page: 'knowledge/documents' },
      { title: 'Data Connectors', page: 'knowledge/connectors' },
    ],
  },
  {
    title: 'Workflows & Rules',
    icon: <WorkflowIcon />,
    page: 'workflows',
    subItems: [
      { title: 'Visual Builder', page: 'workflows/builder' },
      { title: 'Conditional Logic', page: 'workflows/logic' },
      { title: 'Human Escalation', page: 'workflows/escalation' },
    ],
  },
  {
    title: 'Analytics & Reports',
    icon: <AnalyticsIcon />,
    page: 'analytics',
    subItems: [
      { title: 'Performance Dashboard', page: 'analytics/performance' },
      { title: 'Lead Metrics', page: 'analytics/leads' },
      { title: 'Custom Reports', page: 'analytics/reports' },
    ],
  },
  {
    title: 'Preview & Testing',
    icon: <PreviewIcon />,
    page: 'preview',
  },
  {
    title: 'Integrations',
    icon: <IntegrationIcon />,
    page: 'integrations',
    subItems: [
      { title: 'CRM Systems', page: 'integrations/crm' },
      { title: 'Marketing Tools', page: 'integrations/marketing' },
      { title: 'API Management', page: 'integrations/api' },
    ],
  },
  {
    title: 'Security & Compliance',
    icon: <SecurityIcon />,
    page: 'security',
    subItems: [
      { title: 'Security Overview', page: 'security' },
      { title: 'Compliance Overview', page: 'compliance' },
      { title: 'Role-Based Access', page: 'security/rbac' },
      { title: 'Data Encryption', page: 'security/encryption' },
      { title: 'Audit Logs', page: 'security/audit' },
    ],
  },
  {
    title: 'Billing & Plans',
    icon: <BillingIcon />,
    page: 'billing',
  },
  {
    title: 'Settings',
    icon: <SettingsIcon />,
    page: 'settings',
    subItems: [
      { title: 'Account Settings', page: 'settings/account' },
      { title: 'Team Management', page: 'settings/team' },
      { title: 'API & Integrations', page: 'settings/api' },
      { title: 'Notifications', page: 'settings/notifications' },
    ],
  },
  {
    title: 'Support',
    icon: <SupportIcon />,
    page: 'support',
  },
];

export default function SideMenu({ 
  showUserProfile = true,
  userProfile = {
    name: 'John Doe',
    email: 'john@doe.com',
    avatar: '/static/images/avatar/7.jpg'
  }
}: SideMenuProps) {
  const { selectedPage, setSelectedPage } = useWebsiteAgentContext();
  const [openSubMenus, setOpenSubMenus] = React.useState<Record<string, boolean>>({});

  const handleMenuClick = (page: string) => {
    if (setSelectedPage) {
      setSelectedPage(page);
    }
  };

  const handleSubMenuToggle = (title: string) => {
    setOpenSubMenus(prev => ({
      ...prev,
      [title]: !prev[title]
    }));
  };

  const renderMenuItem = (item: any, level: number = 0) => {
    const hasSubItems = item.subItems && item.subItems.length > 0;
    const isOpen = openSubMenus[item.title] || false;
    const isSelected = selectedPage === item.page;

    return (
      <React.Fragment key={item.title}>
        <ListItem disablePadding>
          <ListItemButton
            onClick={() => {
              if (hasSubItems) {
                handleSubMenuToggle(item.title);
              } else {
                handleMenuClick(item.page);
              }
            }}
            selected={isSelected}
            sx={{
              pl: 2 + level * 2,
              '&.Mui-selected': {
                backgroundColor: 'primary.main',
                color: 'primary.contrastText',
                '&:hover': {
                  backgroundColor: 'primary.dark',
                },
              },
            }}
          >
            <ListItemIcon
              sx={{
                color: isSelected ? 'primary.contrastText' : 'inherit',
                minWidth: 40,
              }}
            >
              {item.icon}
            </ListItemIcon>
            <ListItemText 
              primary={item.title}
              primaryTypographyProps={{
                fontSize: level === 0 ? 'body2' : 'caption',
                fontWeight: level === 0 ? 500 : 400,
              }}
            />
            {hasSubItems && (isOpen ? <ExpandLess /> : <ExpandMore />)}
          </ListItemButton>
        </ListItem>
        {hasSubItems && (
          <Collapse in={isOpen} timeout="auto" unmountOnExit>
            <List component="div" disablePadding>
              {item.subItems.map((subItem: any) => renderMenuItem(subItem, level + 1))}
            </List>
          </Collapse>
        )}
      </React.Fragment>
    );
  };

  return (
    <Drawer
      variant="permanent"
      sx={{
        display: { xs: 'none', md: 'block' },
        [`& .${drawerClasses.paper}`]: {
          backgroundColor: 'background.paper',
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          mt: 'calc(var(--template-frame-height, 0px) + 4px)',
          p: 1.5,
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Website Agent
        </Typography>
      </Box>
      <Divider />
      <Box
        sx={{
          overflow: 'auto',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <List sx={{ pt: 1 }}>
          {menuItems.map(item => renderMenuItem(item))}
        </List>
      </Box>
      {showUserProfile && (
        <Stack
          direction="row"
          sx={{
            p: 2,
            gap: 1,
            alignItems: 'center',
            borderTop: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Avatar
            sizes="small"
            alt={userProfile.name}
            src={userProfile.avatar}
            sx={{ width: 36, height: 36 }}
          />
          <Box sx={{ mr: 'auto' }}>
            <Typography variant="body2" sx={{ fontWeight: 500, lineHeight: '16px' }}>
              {userProfile.name}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {userProfile.email}
            </Typography>
          </Box>
        </Stack>
      )}
    </Drawer>
  );
} 