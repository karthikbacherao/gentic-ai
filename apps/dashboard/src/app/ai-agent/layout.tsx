"use client";

import * as React from 'react';
import { alpha } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import { AppTheme } from '@repo/themes/common';
import { styled } from '@mui/material/styles';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import Image from 'next/image';
import SideMenu from './components/SideMenu';
import {
  Dashboard,
  Chat,
  Storage,
  Analytics as AnalyticsIcon,
  Security as SecurityIcon,
  Payment,
  Settings as SettingsIcon,
  Support as SupportIcon,
  Preview,
  AccountTree,
  IntegrationInstructions,
  ListAlt,
  AddCircleOutline,
  CollectionsBookmark,
  SettingsSuggest,
  Rule,
  SupervisorAccount,
  Api,
  BarChart,
  Leaderboard,
  Description,
  VpnKey,
  Lock,
  Visibility,
  ReceiptLong,
  People,
  Palette,
  Notifications,
  HelpCenter as HelpCenterIcon,
  Book,
  ContactSupport as ContactSupportIcon,
  School,
  Language,
  UploadFile,
  Link as LinkIcon,
  Schedule,
  PendingActions,
  Psychology,
} from '@mui/icons-material';
import OperatorAuthGate from '@/components/operator/OperatorAuthGate';
import OperatorGlobalSearch from '@/components/operator/OperatorGlobalSearch';
import OperatorColorModeSync from '@/components/operator/OperatorColorModeSync';
import { useAuth } from '@/contexts/AuthContext';
import {
  OperatorAppearanceProvider,
  useOperatorAppearance,
} from '@/contexts/OperatorAppearanceContext';

// Define MenuItemType interface locally
interface MenuItemType {
  name: string;
  url: string;
  icon: React.ReactNode;
  section: string;
  children?: MenuItemType[];
  subItem?: boolean;
}

const StyledAppBar = styled(AppBar)(({ theme }) => ({
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexShrink: 0,
  borderBottom: '1px solid',
  borderColor: (theme.vars || theme).palette.divider,
  backgroundColor: (theme.vars || theme).palette.background.paper,
  boxShadow: 'none',
  backgroundImage: 'none',
  zIndex: theme.zIndex.drawer + 2,
  flex: '0 0 auto',
  'html:has(&)': {
    '--template-frame-height': '72px',
  },
}));

const aiAgentMenuItems: MenuItemType[] = [
    {
      name: 'Overview',
      url: '/',
      icon: <Dashboard />,
      section: 'AI Agent',
    },
    {
      name: 'Agent Management',
      url: '/agents',
      icon: <Chat />,
      section: 'AI Agent',
      children: [
        {
          name: 'All Agents',
          url: '/agents',
          icon: <ListAlt />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Create Agent',
          url: '/agents/create',
          icon: <AddCircleOutline />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Agent Templates',
          url: '/agents/templates',
          icon: <CollectionsBookmark />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Agent Skills',
          url: '/agents/skills',
          icon: <Psychology />,
          section: 'AI Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Knowledge Sources',
      url: '/knowledge',
      icon: <Storage />,
      section: 'AI Agent',
      children: [
        {
          name: 'Website Crawling',
          url: '/knowledge/website',
          icon: <Language />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Document Upload',
          url: '/knowledge/documents',
          icon: <UploadFile />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Data Connectors',
          url: '/knowledge/connectors',
          icon: <LinkIcon />,
          section: 'AI Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Workflows & Rules',
      url: '/workflows',
      icon: <AccountTree />,
      section: 'AI Agent',
      children: [
        {
          name: 'Visual Builder',
          url: '/workflows/builder',
          icon: <SettingsSuggest />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Conditional Logic',
          url: '/workflows/logic',
          icon: <Rule />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Human Escalation',
          url: '/workflows/escalation',
          icon: <SupervisorAccount />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'API Triggers',
          url: '/workflows/api-triggers',
          icon: <Api />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Workflow Status',
          url: '/workflows/status',
          icon: <PendingActions />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Schedules',
          url: '/workflows/schedules',
          icon: <Schedule />,
          section: 'AI Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Analytics & Reports',
      url: '/analytics',
      icon: <AnalyticsIcon />,
      section: 'AI Agent',
      children: [
        {
          name: 'Performance Dashboard',
          url: '/analytics/performance',
          icon: <BarChart />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Lead Metrics',
          url: '/analytics/leads',
          icon: <Leaderboard />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Custom Reports',
          url: '/analytics/reports',
          icon: <Description />,
          section: 'AI Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Agent Preview & Testing',
      url: '/playground',
      icon: <Preview />,
      section: 'AI Agent',
    },
    {
      name: 'Integrations',
      url: '/integrations',
      icon: <IntegrationInstructions />,
      section: 'AI Agent',
      children: [
        {
          name: 'CRM Integrations',
          url: '/integrations/crm',
          icon: <People />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Marketing Automation',
          url: '/integrations/marketing',
          icon: <SettingsSuggest />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Ticketing Systems',
          url: '/integrations/ticketing',
          icon: <ReceiptLong />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'API Management',
          url: '/integrations/api',
          icon: <Api />,
          section: 'AI Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Security & Compliance',
      url: '/security',
      icon: <SecurityIcon />,
      section: 'AI Agent',
      children: [
        {
          name: 'Security Overview',
          url: '/security',
          icon: <SecurityIcon />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Compliance Overview',
          url: '/compliance',
          icon: <SecurityIcon />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Role-Based Access',
          url: '/security/rbac',
          icon: <VpnKey />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Data Encryption',
          url: '/security/encryption',
          icon: <Lock />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'PII Handling',
          url: '/security/pii',
          icon: <Visibility />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Audit Logs',
          url: '/security/audit',
          icon: <ReceiptLong />,
          section: 'AI Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Billing & Subscription',
      url: '/billing',
      icon: <Payment />,
      section: 'AI Agent',
      children: [
        {
          name: 'Usage Tracking',
          url: '/billing/usage',
          icon: <BarChart />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Payment History',
          url: '/billing/history',
          icon: <ReceiptLong />,
          section: 'AI Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Settings',
      url: '/settings',
      icon: <SettingsIcon />,
      section: 'AI Agent',
      children: [
        {
          name: 'General Settings',
          url: '/settings/general',
          icon: <SettingsIcon />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'User Management',
          url: '/settings/users',
          icon: <People />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Branding & Customization',
          url: '/settings/branding',
          icon: <Palette />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Notifications',
          url: '/settings/notifications',
          icon: <Notifications />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'API Settings',
          url: '/settings/api',
          icon: <Api />,
          section: 'AI Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Support & Documentation',
      url: '/support',
      icon: <SupportIcon />,
      section: 'AI Agent',
      children: [
        {
          name: 'Help Center',
          url: '/support/help',
          icon: <HelpCenterIcon />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'API Documentation',
          url: '/support/api-docs',
          icon: <Book />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Contact Support',
          url: '/support/contact',
          icon: <ContactSupportIcon />,
          section: 'AI Agent',
          subItem: true,
        },
        {
          name: 'Training Resources',
          url: '/support/training',
          icon: <School />,
          section: 'AI Agent',
          subItem: true,
        },
      ],
    },
  ];

function OperatorShellLayout({ children }: { children: React.ReactNode }) {
  const { settings } = useOperatorAppearance();
  const { user, logout } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const closeMobileNav = React.useCallback(() => {
    setMobileNavOpen(false);
  }, []);

  const customVars = {
    sizing: settings.sizing,
    borderRadius: settings.borderRadius,
    brandColors: {
      primary: { 400: settings.primaryColor, main: settings.primaryColor },
      secondary: { 400: settings.secondaryColor, main: settings.secondaryColor },
    },
  };

  return (
    <AppTheme
      themeId={settings.uiThemeId}
      disableCustomTheme={false}
      customVars={customVars}
    >
      <CssBaseline enableColorScheme />
      <OperatorColorModeSync colorMode={settings.colorMode} />
      <StyledAppBar className="Docs-templateFrame">
        <Toolbar
          variant="dense"
          disableGutters
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            width: '100%',
            p: '8px 12px',
            gap: 1,
            minHeight: 'var(--template-frame-height)',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              minWidth: { xs: 'auto', sm: 180 },
            }}
          >
            <IconButton
              edge="start"
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileNavOpen((open) => !open)}
              sx={{ display: { md: 'none' }, ml: 0.5 }}
            >
              <MenuIcon />
            </IconButton>
            <Box
              component="a"
              href="/"
              sx={{
                display: 'flex',
                alignItems: 'center',
                textDecoration: 'none',
                cursor: 'pointer',
              }}
            >
              <Image
                src="/gentic-logo.png"
                alt="Gentic Logo"
                width={150}
                height={50}
                style={{ objectFit: 'contain' }}
              />
            </Box>
          </Box>
          <Box
            sx={{
              display: { xs: 'none', md: 'flex' },
              flex: 1,
              justifyContent: 'center',
              px: 2,
              maxWidth: 520,
            }}
          >
            <OperatorGlobalSearch />
          </Box>
          <Box sx={{ width: { xs: 0, md: 180 } }} />
        </Toolbar>
      </StyledAppBar>

      <Box sx={{ display: 'flex', minHeight: '100vh', pt: 'var(--template-frame-height, 72px)' }}>
        <SideMenu
          menuItems={aiAgentMenuItems}
          mobileOpen={mobileNavOpen}
          onMobileClose={closeMobileNav}
          userProfile={
            user
              ? {
                  name: user.name || 'User',
                  email: user.email,
                  role: user.role,
                }
              : undefined
          }
          onLogout={() => {
            void logout();
          }}
        />
        <Box
          component="main"
          sx={(theme) => ({
            flexGrow: 1,
            backgroundColor: theme.vars
              ? `rgba(${theme.vars.palette.background.defaultChannel} / 1)`
              : alpha(theme.palette.background.default, 1),
            overflow: 'auto',
            display: 'flex',
            flexDirection: 'column',
            minWidth: 0,
          })}
        >
          <Stack
            spacing={2}
            sx={{
              flex: 1,
              px: { xs: 2, sm: 3 },
              pb: 5,
              width: '100%',
              overflowY: 'auto',
              overflowX: 'hidden',
              minHeight: 0,
              boxSizing: 'border-box',
            }}
          >
            {children as React.ReactNode}
          </Stack>
        </Box>
      </Box>
    </AppTheme>
  );
}

export default function AIAgentLayout({ children }: { children: React.ReactNode }) {
  return (
    <OperatorAuthGate>
      <OperatorAppearanceProvider>
        <OperatorShellLayout>{children}</OperatorShellLayout>
      </OperatorAppearanceProvider>
    </OperatorAuthGate>
  );
} 