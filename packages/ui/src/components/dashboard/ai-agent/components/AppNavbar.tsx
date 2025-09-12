// @ts-nocheck
"use client";

// @ts-nocheck
import * as React from 'react';
import { styled } from '@mui/material/styles';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Badge from '@mui/material/Badge';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsIcon from '@mui/icons-material/Notifications';
import AccountCircle from '@mui/icons-material/AccountCircle';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Link from '@mui/material/Link';
import Box from '@mui/material/Box';
import { useAIAgentContext } from '../context/AIAgentContext';

const drawerWidth = 240;

const StyledAppBar = styled(AppBar)(({ theme }) => ({
  zIndex: theme.zIndex.drawer + 1,
  transition: theme.transitions.create(['width', 'margin'], {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  marginLeft: drawerWidth,
  width: `calc(100% - ${drawerWidth}px)`,
  [theme.breakpoints.down('md')]: {
    marginLeft: 0,
    width: '100%',
  },
}));

const getBreadcrumbs = (selectedPage: string) => {
  const pageMap: Record<string, string[]> = {
    'overview': ['Dashboard', 'Overview'],
    'agents': ['Dashboard', 'Agent Management', 'All Agents'],
    'create-agent': ['Dashboard', 'Agent Management', 'Create Agent'],
    'templates': ['Dashboard', 'Agent Management', 'Agent Templates'],
    'knowledge': ['Dashboard', 'Knowledge Sources'],
    'knowledge/website': ['Dashboard', 'Knowledge Sources', 'Website Crawling'],
    'knowledge/documents': ['Dashboard', 'Knowledge Sources', 'Document Upload'],
    'knowledge/connectors': ['Dashboard', 'Knowledge Sources', 'Data Connectors'],
    'workflows': ['Dashboard', 'Workflows & Rules'],
    'workflows/builder': ['Dashboard', 'Workflows & Rules', 'Visual Builder'],
    'workflows/logic': ['Dashboard', 'Workflows & Rules', 'Conditional Logic'],
    'workflows/escalation': ['Dashboard', 'Workflows & Rules', 'Human Escalation'],
    'analytics': ['Dashboard', 'Analytics & Reports'],
    'analytics/performance': ['Dashboard', 'Analytics & Reports', 'Performance Dashboard'],
    'analytics/leads': ['Dashboard', 'Analytics & Reports', 'Lead Metrics'],
    'analytics/reports': ['Dashboard', 'Analytics & Reports', 'Custom Reports'],
    'preview': ['Dashboard', 'Preview & Testing'],
    'integrations': ['Dashboard', 'Integrations'],
    'integrations/crm': ['Dashboard', 'Integrations', 'CRM Systems'],
    'integrations/marketing': ['Dashboard', 'Integrations', 'Marketing Tools'],
    'integrations/ticketing': ['Dashboard', 'Integrations', 'Ticketing Systems'],
    'integrations/api': ['Dashboard', 'Integrations', 'API Management'],
    'security': ['Dashboard', 'Security & Compliance', 'Security Overview'],
    'compliance': ['Dashboard', 'Security & Compliance', 'Compliance Overview'],
    'security/rbac': ['Dashboard', 'Security & Compliance', 'Role-Based Access'],
    'security/encryption': ['Dashboard', 'Security & Compliance', 'Data Encryption'],
    'security/audit': ['Dashboard', 'Security & Compliance', 'Audit Logs'],
                    'billing': ['Dashboard', 'Billing & Plans'],
                'settings': ['Dashboard', 'Settings'],
                'settings/general': ['Dashboard', 'Settings', 'General Settings'],
                'settings/branding': ['Dashboard', 'Settings', 'Branding & Customization'],
                'settings/account': ['Dashboard', 'Settings', 'Account Settings'],
                'settings/team': ['Dashboard', 'Settings', 'Team Management'],
                'settings/api': ['Dashboard', 'Settings', 'API & Integrations'],
                'settings/notifications': ['Dashboard', 'Settings', 'Notifications'],
                'support': ['Dashboard', 'Support & Documentation'],
                'support/help': ['Dashboard', 'Support & Documentation', 'Help Center'],
                'support/api-docs': ['Dashboard', 'Support & Documentation', 'API Documentation'],
                'support/contact': ['Dashboard', 'Support & Documentation', 'Contact Support'],
                'support/training': ['Dashboard', 'Support & Documentation', 'Training Resources'],
  };

  return pageMap[selectedPage] || ['Dashboard'];
};

export default function AppNavbar() {
  const { selectedPage } = useAIAgentContext();
  const breadcrumbs = getBreadcrumbs(selectedPage);

  return (
    <StyledAppBar
      position="fixed"
      sx={{
        backgroundColor: 'background.paper',
        color: 'text.primary',
        boxShadow: 'none',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Toolbar
        sx={{
          pr: '24px',
          minHeight: '64px',
        }}
      >
        <IconButton
          edge="start"
          color="inherit"
          aria-label="open drawer"
          sx={{
            marginRight: '36px',
            display: { md: 'none' },
          }}
        >
          <MenuIcon />
        </IconButton>
        
        <Box sx={{ flexGrow: 1 }}>
          <Breadcrumbs aria-label="breadcrumb" sx={{ color: 'text.secondary' }}>
            {breadcrumbs.map((crumb, index) => (
              <Typography
                key={index}
                variant="body2"
                color={index === breadcrumbs.length - 1 ? 'text.primary' : 'text.secondary'}
                sx={{ fontWeight: index === breadcrumbs.length - 1 ? 600 : 400 }}
              >
                {crumb}
              </Typography>
            ))}
          </Breadcrumbs>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton color="inherit">
            <Badge badgeContent={4} color="error">
              <NotificationsIcon />
            </Badge>
          </IconButton>
          <IconButton
            size="large"
            aria-label="account of current user"
            aria-controls="menu-appbar"
            aria-haspopup="true"
            color="inherit"
          >
            <AccountCircle />
          </IconButton>
        </Box>
      </Toolbar>
    </StyledAppBar>
  );
} 