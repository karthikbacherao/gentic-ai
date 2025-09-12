// @ts-nocheck
"use client";
import * as React from 'react';
import type {} from '@mui/x-date-pickers/themeAugmentation';
import type {} from '@mui/x-charts/themeAugmentation';
import type {} from '@mui/x-data-grid-pro/themeAugmentation';
import type {} from '@mui/x-tree-view/themeAugmentation';
import { alpha } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Stack from '@mui/material/Stack';

import Header from '../components/Header';
import MainGrid from '../components/MainGrid';
import SideMenu from '../components/SideMenu';
import Box from '@mui/material/Box';
import { AppTheme } from '@repo/themes/common';
import {
  chartsCustomizations,
  dataGridCustomizations,
  datePickersCustomizations,
  treeViewCustomizations,
} from '../theme/customizations';
import { createTheme, ThemeProvider, styled, useColorScheme } from '@mui/material/styles';
import Tooltip from '@mui/material/Tooltip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Select from '@mui/material/Select';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import SvgIcon from '@mui/material/SvgIcon';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import LightModeIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeIcon from '@mui/icons-material/DarkModeOutlined';
import PaletteIcon from '@mui/icons-material/PaletteOutlined';
import Slider from '@mui/material/Slider';
import Typography from '@mui/material/Typography';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import { MenuItem as MenuItemType } from '../components/MenuContent';
import { usePathname } from 'next/navigation';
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
  Language,
  UploadFile,
  Link as LinkIcon,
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
} from '@mui/icons-material';

// Import website agent specific pages
import {
  Overview, 
  Analytics,
  Agents, 
  CreateAgent, 
  Templates, 
  WebsiteCrawling, 
  DocumentUpload, 
  DataConnectors, 
  Knowledge, 
  CreateKnowledgeSource, 
  Preview as PreviewPage,
  PerformanceDashboard,
  LeadMetrics,
  CustomReports,
  Workflows,
  WorkflowBuilder,
  ConditionalLogic,
  HumanEscalation,
  ApiTriggers,
  Security,
  Compliance,
  RoleBasedAccess,
  DataEncryption,
  PIIHandling,
  AuditLogs,
  BillingOverview,
  SubscriptionPlans,
  UsageTracking,
  PaymentHistory,
  Settings,
  GeneralSettings,
  BrandingSettings,
  AccountSettings,
  TeamSettings,
  ApiSettings,
  NotificationsSettings,
  Support,
  HelpCenter,
  ApiDocs,
  ContactSupport,
  TrainingResources,
  Integrations,
  CrmIntegrations,
  MarketingIntegrations,
  TicketingIntegrations,
  ApiIntegrations,
} from './pages';

const StyledAppBar = styled(AppBar)(({ theme }) => ({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexShrink: 0,
  borderBottom: '1px solid',
  borderColor: (theme.vars || theme).palette.divider,
  backgroundColor: (theme.vars || theme).palette.background.paper,
  boxShadow: 'none',
  backgroundImage: 'none',
  zIndex: theme.zIndex.drawer + 1,
  flex: '0 0 auto',
  'html:has(&)': {
    '--template-frame-height': '52px',
    '& [data-screenshot="toggle-mode"]': { display: 'none' },
    '& .MuiInputBase-root:has(> [data-screenshot="toggle-mode"])': { display: 'none' },
  },
}));

function ColorSchemeControls() {
  const { mode, systemMode, setMode } = useColorScheme();
  const [anchorEl, setAnchorEl] = React.useState(null);
  const open = Boolean(anchorEl);
  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };
  const handleClose = () => {
    setAnchorEl(null);
  };
  const handleMode = (targetMode) => () => {
    setMode(targetMode);
    handleClose();
  };
  if (!mode) {
    return (
      <Box
        sx={(theme) => {
          const borderColor =
            theme.palette.mode === 'light' ? 'rgba(0, 0, 0, 0.23)' : 'rgba(255, 255, 255, 0.23)';
          return {
            verticalAlign: 'bottom',
            display: 'inline-flex',
            width: 32,
            height: 32,
            borderRadius: (theme.vars || theme).shape.borderRadius,
            border: '1px solid',
            borderColor: theme.vars
              ? `rgba(${theme.vars.palette.common.onBackgroundChannel} / 0.23)`
              : borderColor,
          };
        }}
      />
    );
  }
  const resolvedMode = systemMode || mode;
  const icon = {
    light: <LightModeIcon />,
    dark: <DarkModeIcon />,
  }[resolvedMode];

  return (
    <>
      <Tooltip title="Toggle color mode">
        <IconButton
          onClick={handleClick}
          size="small"
          aria-controls={open ? 'color-mode-menu' : undefined}
          aria-haspopup="true"
          aria-expanded={open ? 'true' : undefined}
          data-screenshot="toggle-mode"
        >
          {icon}
        </IconButton>
      </Tooltip>
      <Menu
        id="color-mode-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        MenuListProps={{
          'aria-labelledby': 'color-mode-button',
        }}
      >
        <MenuItem onClick={handleMode('light')}>
          <LightModeIcon sx={{ mr: 1 }} />
          Light
        </MenuItem>
        <MenuItem onClick={handleMode('dark')}>
          <DarkModeIcon sx={{ mr: 1 }} />
          Dark
        </MenuItem>
      </Menu>
    </>
  );
}

export function ThemeSelector({ value, onChange }) {
  return (
    <Select
      size="small"
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      startAdornment={
        <InputAdornment position="start" sx={{ display: { sm: 'none' } }}>
          <PaletteIcon fontSize="small" color="primary" />
        </InputAdornment>
      }
      sx={(theme) => ({
        pl: { sm: 0 },
        minWidth: { xs: 64, sm: 176 },
        '& .MuiSelect-select': {
          pl: { sm: 1.5 },
        },
        [theme.breakpoints.only('xs')]: {
          '& .MuiSelect-select': {
            width: 'auto',
            position: 'absolute',
            inset: 0,
            opacity: 0,
          },
        },
      })}
    >
      <MenuItem value="material">Material Theme</MenuItem>
      <MenuItem value="base">Base Theme</MenuItem>
      <MenuItem value="grayscale">Grayscale Theme</MenuItem>
      <MenuItem value="gradient">Gradient Modern Theme</MenuItem>
      <MenuItem value="dashboard">Dashboard Theme</MenuItem>
      <MenuItem value="radix">Radix Theme</MenuItem>
      <MenuItem value="shadcn">Shadcn Theme</MenuItem>
    </Select>
  );
}

const xThemeComponents = {
  ...chartsCustomizations,
  ...dataGridCustomizations,
  ...datePickersCustomizations,
  ...treeViewCustomizations,
};

export default function WebsiteAgentDashboard(props: { 
  disableCustomTheme?: boolean;
}) {
  const pathname = usePathname();
  
  // Extract agentId from pathname if it matches the pattern /website-agent/[agent-id]
  const agentIdMatch = pathname.match(/\/website-agent\/([a-zA-Z0-9-]+)$/);
  const agentId = agentIdMatch ? agentIdMatch[1] : null;
  
  const [selectedTheme, setSelectedTheme] = React.useState('dashboard');
  const [sizing, setSizing] = React.useState<'dense' | 'compact' | 'comfortable'>('compact');
  const [primaryColor, setPrimaryColor] = React.useState('#1976d2');
  const [secondaryColor, setSecondaryColor] = React.useState('#9c27b0');
    const [borderRadius, setBorderRadius] = React.useState(8);
  
  // Website Agent menu items with submenu items
  const websiteAgentMenuItems: MenuItemType[] = [
    {
      name: 'Overview',
      url: '/website-agent',
      icon: <Dashboard />,
      section: 'Website Agent',
    },
    {
      name: 'Agent Management',
      url: '/website-agent/agents',
      icon: <Chat />,
      section: 'Website Agent',
      children: [
        {
          name: 'All Agents',
          url: '/website-agent/agents',
          icon: <ListAlt />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Create Agent',
          url: '/website-agent/create-agent',
          icon: <AddCircleOutline />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Agent Templates',
          url: '/website-agent/templates',
          icon: <CollectionsBookmark />,
          section: 'Website Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Knowledge Sources',
      url: '/website-agent/knowledge',
      icon: <Storage />,
      section: 'Website Agent',
      children: [
        {
          name: 'Website Crawling',
          url: '/website-agent/knowledge/website',
          icon: <Language />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Document Upload',
          url: '/website-agent/knowledge/documents',
          icon: <UploadFile />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Data Connectors',
          url: '/website-agent/knowledge/connectors',
          icon: <LinkIcon />,
          section: 'Website Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Workflows & Rules',
      url: '/website-agent/workflows',
      icon: <AccountTree />,
      section: 'Website Agent',
      children: [
        {
          name: 'Visual Builder',
          url: '/website-agent/workflows/builder',
          icon: <SettingsSuggest />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Conditional Logic',
          url: '/website-agent/workflows/logic',
          icon: <Rule />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Human Escalation',
          url: '/website-agent/workflows/escalation',
          icon: <SupervisorAccount />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'API Triggers',
          url: '/website-agent/workflows/api-triggers',
          icon: <Api />,
          section: 'Website Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Analytics & Reports',
      url: '/website-agent/analytics',
      icon: <AnalyticsIcon />,
      section: 'Website Agent',
      children: [
        {
          name: 'Performance Dashboard',
          url: '/website-agent/analytics/performance',
          icon: <BarChart />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Lead Metrics',
          url: '/website-agent/analytics/leads',
          icon: <Leaderboard />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Custom Reports',
          url: '/website-agent/analytics/reports',
          icon: <Description />,
          section: 'Website Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Agent Preview & Testing',
      url: '/website-agent/preview',
      icon: <Preview />,
      section: 'Website Agent',
    },
    {
      name: 'Integrations',
      url: '/website-agent/integrations',
      icon: <IntegrationInstructions />,
      section: 'Website Agent',
      children: [
        {
          name: 'CRM Integrations',
          url: '/website-agent/integrations/crm',
          icon: <People />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Marketing Automation',
          url: '/website-agent/integrations/marketing',
          icon: <SettingsSuggest />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Ticketing Systems',
          url: '/website-agent/integrations/ticketing',
          icon: <ReceiptLong />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'API Management',
          url: '/website-agent/integrations/api',
          icon: <Api />,
          section: 'Website Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Security & Compliance',
      url: '/website-agent/security',
      icon: <SecurityIcon />,
      section: 'Website Agent',
      children: [
        {
          name: 'Security Overview',
          url: '/website-agent/security',
          icon: <SecurityIcon />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Compliance Overview',
          url: '/website-agent/compliance',
          icon: <SecurityIcon />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Role-Based Access',
          url: '/website-agent/security/rbac',
          icon: <VpnKey />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Data Encryption',
          url: '/website-agent/security/encryption',
          icon: <Lock />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'PII Handling',
          url: '/website-agent/security/pii',
          icon: <Visibility />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Audit Logs',
          url: '/website-agent/security/audit',
          icon: <ReceiptLong />,
          section: 'Website Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Billing & Subscription',
      url: '/website-agent/billing',
      icon: <Payment />,
      section: 'Website Agent',
      children: [
        /*
        {
          name: 'Subscription Plans',
          url: '/website-agent/billing/plans',
          icon: <Payment />,
          section: 'Website Agent',
          subItem: true,
        },
        */
        {
          name: 'Usage Tracking',
          url: '/website-agent/billing/usage',
          icon: <BarChart />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Payment History',
          url: '/website-agent/billing/history',
          icon: <ReceiptLong />,
          section: 'Website Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Settings',
      url: '/website-agent/settings',
      icon: <SettingsIcon />,
      section: 'Website Agent',
      children: [
        {
          name: 'General Settings',
          url: '/website-agent/settings/general',
          icon: <SettingsIcon />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'User Management',
          url: '/website-agent/settings/users',
          icon: <People />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Branding & Customization',
          url: '/website-agent/settings/branding',
          icon: <Palette />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Notifications',
          url: '/website-agent/settings/notifications',
          icon: <Notifications />,
          section: 'Website Agent',
          subItem: true,
        },
      ],
    },
    {
      name: 'Support & Documentation',
      url: '/website-agent/support',
      icon: <SupportIcon />,
      section: 'Website Agent',
      children: [
        {
          name: 'Help Center',
          url: '/website-agent/support/help',
                      icon: <HelpCenterIcon />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'API Documentation',
          url: '/website-agent/support/api-docs',
          icon: <Book />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Contact Support',
          url: '/website-agent/support/contact',
                      icon: <ContactSupportIcon />,
          section: 'Website Agent',
          subItem: true,
        },
        {
          name: 'Training Resources',
          url: '/website-agent/support/training',
          icon: <School />,
          section: 'Website Agent',
          subItem: true,
        },
      ],
    },
  ];
  
  // Compose customVars for AppTheme
  const customVars = {
    sizing,
    borderRadius,
    brandColors: {
      primary: { 400: primaryColor, main: primaryColor },
      secondary: { 400: secondaryColor, main: secondaryColor },
    },
  };

  return (
    <>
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
           <Box sx={{ width: { xs: 'auto', sm: 0 }, '& > *': { width: 'max-content' } }}>
             <Button
               variant="text"
               size="small"
               aria-label="Website Agent"
               startIcon={<SmartToyIcon />}
               component="a"
               sx={{ display: { xs: 'none', sm: 'flex' } }}
             >
              Website Agent Dashboard
             </Button>
             <IconButton
               size="small"
               aria-label="Back to templates"
               component="a"
               sx={{ display: { xs: 'auto', sm: 'none' } }}
             >
               <SmartToyIcon />
             </IconButton>
           </Box>
           <Box
             sx={{
               display: 'flex',
               justifyContent: 'flex-end',
               gap: 1,
               width: { xs: 'auto', sm: 0 },
               '& > *': { flexShrink: 0 },
             }}
           >
             {/* Sizing Selector */}
             <Select
               size="small"
               value={sizing}
               onChange={e => setSizing(e.target.value)}
               sx={{ minWidth: 100 }}
             >
               <MenuItem value="dense">Dense</MenuItem>
               <MenuItem value="compact">Compact</MenuItem>
               <MenuItem value="comfortable">Comfortable</MenuItem>
             </Select>
             {/* Brand Color Pickers */}
             <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
               <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                 <span style={{ fontSize: 12 }}>Primary</span>
                 <input
                   type="color"
                   value={primaryColor}
                   onChange={e => setPrimaryColor(e.target.value)}
                   style={{ width: 28, height: 28, border: 'none', background: 'none', padding: 0 }}
                   aria-label="Primary color"
                 />
               </label>
               <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                 <span style={{ fontSize: 12 }}>Secondary</span>
                 <input
                   type="color"
                   value={secondaryColor}
                   onChange={e => setSecondaryColor(e.target.value)}
                   style={{ width: 28, height: 28, border: 'none', background: 'none', padding: 0 }}
                   aria-label="Secondary color"
                 />
               </label>
             </Box>
             {/* Border Radius Slider */}
             <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 120, maxWidth: 180 }}>
               <span style={{ fontSize: 12, marginRight: 8 }}>Radius</span>
               <Slider
                 size="small"
                 min={0}
                 max={32}
                 step={1}
                 value={borderRadius}
                 onChange={(_, v) => setBorderRadius(Number(v))}
                 valueLabelDisplay="auto"
                 sx={{ width: 80, mx: 1 }}
                 aria-label="Border radius"
               />
               <span style={{ fontSize: 12, minWidth: 24, textAlign: 'right' }}>{borderRadius}px</span>
             </Box>
             <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />
             <ThemeSelector
               value={selectedTheme}
               onChange={(newTheme) => setSelectedTheme(newTheme)}
             />
             <ColorSchemeControls />
           </Box>
         </Toolbar>
       </StyledAppBar>

    <AppTheme 
      themeId={selectedTheme}
      disableCustomTheme={props.disableCustomTheme || selectedTheme === "material2"} 
      customVars={customVars}
      {...props} 
      themeComponents={xThemeComponents}>
      <CssBaseline enableColorScheme />
      <Box sx={{ display: 'flex', height: '100vh' }}>
        <SideMenu menuItems={websiteAgentMenuItems} />
        {/* Main content */}
        <Box
          component="main"
          sx={(theme) => ({
            flexGrow: 1,
            backgroundColor: theme.vars
              ? `rgba(${theme.vars.palette.background.defaultChannel} / 1)`
              : alpha(theme.palette.background.default, 1),
            overflow: 'auto',
            height: '100vh',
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
              mt: { xs: 8, md: 0 },
              width: '100%',
              overflowY: 'auto',
              overflowX: 'hidden',
              minHeight: 0,
              boxSizing: 'border-box',
            }}
          >
            {pathname.includes('/agents') && !pathname.includes('/create-agent') && !pathname.includes('/templates') ? <Agents /> :
             pathname.includes('/create-agent') ? <CreateAgent /> :
             pathname.includes('/templates') ? <Templates /> :
             pathname.includes('/knowledge/website') ? <WebsiteCrawling /> :
             pathname.includes('/knowledge/documents') ? <DocumentUpload /> :
             pathname.includes('/knowledge/connectors') ? <DataConnectors /> :
             pathname.includes('/knowledge') && !pathname.includes('/knowledge/') ? <Knowledge /> :
             pathname.includes('/create-knowledge') ? <CreateKnowledgeSource /> :
             pathname.includes('/workflows/builder') ? <WorkflowBuilder /> :
             pathname.includes('/workflows/logic') ? <ConditionalLogic /> :
             pathname.includes('/workflows/escalation') ? <HumanEscalation /> :
             pathname.includes('/workflows/api-triggers') ? <ApiTriggers /> :
             pathname.includes('/workflows') ? <Workflows /> :
             pathname.includes('/analytics/performance') ? <PerformanceDashboard /> :
             pathname.includes('/analytics/leads') ? <LeadMetrics /> :
             pathname.includes('/analytics/reports') ? <CustomReports /> :
             pathname.includes('/analytics') ? <Analytics /> :
             pathname.includes('/security/rbac') ? <RoleBasedAccess /> :
             pathname.includes('/security/encryption') ? <DataEncryption /> :
             pathname.includes('/security/pii') ? <PIIHandling /> :
             pathname.includes('/security/audit') ? <AuditLogs /> :
             pathname.includes('/security') ? <Security /> :
             pathname.includes('/compliance') ? <Compliance /> :
             pathname.includes('/preview') || pathname.includes('/live-preview') || agentId ? <PreviewPage agentId={agentId} /> :
             pathname.includes('/integrations/crm') ? <CrmIntegrations /> :
             pathname.includes('/integrations/marketing') ? <MarketingIntegrations /> :
             pathname.includes('/integrations/ticketing') ? <TicketingIntegrations /> :
             pathname.includes('/integrations/api') ? <ApiIntegrations /> :
             pathname.includes('/integrations') ? <Integrations /> :
             pathname.includes('/billing/plans') ? <SubscriptionPlans /> :
             pathname.includes('/billing/usage') ? <UsageTracking /> :
             pathname.includes('/billing/history') ? <PaymentHistory /> :
             pathname.includes('/billing') ? <BillingOverview /> :
             pathname.includes('/settings/general') ? <GeneralSettings /> :
             pathname.includes('/settings/branding') ? <BrandingSettings /> :
             pathname.includes('/settings/account') ? <AccountSettings /> :
             pathname.includes('/settings/team') ? <TeamSettings /> :
             pathname.includes('/settings/api') ? <ApiSettings /> :
             pathname.includes('/settings/notifications') ? <NotificationsSettings /> :
             pathname.includes('/settings') ? <Settings /> :
             pathname.includes('/support/help') ? <HelpCenter /> :
             pathname.includes('/support/api-docs') ? <ApiDocs /> :
             pathname.includes('/support/contact') ? <ContactSupport /> :
             pathname.includes('/support/training') ? <TrainingResources /> :
             pathname.includes('/support') ? <Support /> :
             <Overview />}
          </Stack>
        </Box>
      </Box>
    </AppTheme>
    </>
  );
} 