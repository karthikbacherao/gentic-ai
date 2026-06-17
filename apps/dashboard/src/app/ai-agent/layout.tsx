"use client";

import * as React from 'react';
import { alpha } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import { AppTheme } from '@repo/themes/common';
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
import Slider from '@mui/material/Slider';
import Typography from '@mui/material/Typography';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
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
  LightModeOutlined,
  DarkModeOutlined,
  PaletteOutlined,
  Language,
  UploadFile,
  Link as LinkIcon,
  Schedule,
  Psychology,
} from '@mui/icons-material';
import OperatorAuthGate from '@/components/operator/OperatorAuthGate';
import OperatorGlobalSearch from '@/components/operator/OperatorGlobalSearch';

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
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexShrink: 0,
  borderBottom: '1px solid',
  borderColor: (theme.vars || theme).palette.divider,
  backgroundColor: '#ffffff',
  boxShadow: 'none',
  backgroundImage: 'none',
  zIndex: theme.zIndex.drawer + 1,
  flex: '0 0 auto',
  'html:has(&)': {
    '--template-frame-height': '72px',
    '& [data-screenshot="toggle-mode"]': { display: 'none' },
    '& .MuiInputBase-root:has(> [data-screenshot="toggle-mode"])': { display: 'none' },
  },
}));

function ColorSchemeControls() {
  const { mode, setMode } = useColorScheme();
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);
  
  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };
  
  const handleClose = () => {
    setAnchorEl(null);
  };
  
  const handleMode = (targetMode: string) => () => {
    setMode(targetMode as any);
    handleClose();
  };
  
  if (!mode) {
    return (
      <Box
        sx={(theme) => ({
          verticalAlign: 'bottom',
          display: 'inline-flex',
          width: 32,
          height: 32,
          borderRadius: (theme.vars || theme).shape.borderRadius,
          border: '1px solid',
          borderColor: theme.vars
            ? `rgba(${theme.vars.palette.common.onBackgroundChannel} / 0.23)`
            : 'rgba(0, 0, 0, 0.23)',
        })}
      />
    );
  }
  
  const icon = {
    light: <LightModeOutlined />,
    dark: <DarkModeOutlined />,
    system: <LightModeOutlined />,
  }[mode || 'light'];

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
          <LightModeOutlined sx={{ mr: 1 }} />
          Light
        </MenuItem>
        <MenuItem onClick={handleMode('dark')}>
          <DarkModeOutlined sx={{ mr: 1 }} />
          Dark
        </MenuItem>
      </Menu>
    </>
  );
}

function ThemeSelector({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <Select
      size="small"
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      startAdornment={
        <InputAdornment position="start" sx={{ display: { sm: 'none' } }}>
          <PaletteOutlined fontSize="small" color="primary" />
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

export default function AIAgentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  
  // Extract agentId from pathname if it matches the pattern /ai-agent/[agent-id]
  const agentIdMatch = pathname.match(/\/ai-agent\/([a-zA-Z0-9-]+)$/);
  const agentId = agentIdMatch ? agentIdMatch[1] : null;
  
  const [selectedTheme, setSelectedTheme] = React.useState('dashboard');
  const [sizing, setSizing] = React.useState<'dense' | 'compact' | 'comfortable'>('compact');
  const [primaryColor, setPrimaryColor] = React.useState('#1976d2');
  const [secondaryColor, setSecondaryColor] = React.useState('#9c27b0');
  const [borderRadius, setBorderRadius] = React.useState(8);
  
  // PRD operator menu — root URLs; Schedules under Workflows; Skills under Agent Management (GD-1q, GD-1r)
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
          name: 'Team & Roles',
          url: '/settings/team',
          icon: <People />,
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
    <OperatorAuthGate>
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
           <Box sx={{ 
             width: { xs: 'auto', sm: 0 }, 
             '& > *': { width: 'max-content' },
             display: 'flex',
             alignItems: 'center'
           }}>
             <Box
               component="a"
               href="/"
               sx={{ 
                 display: { xs: 'none', sm: 'flex' },
                 alignItems: 'center',
                 textDecoration: 'none',
                 cursor: 'pointer'
               }}
             >
               <Image
                 src="/gentic-logo.png"
                 alt="Gentic Logo"
                 width={150}
                 height={60}
                 style={{ objectFit: 'contain' }}
               />
             </Box>
             <Box
               component="a"
               href="/"
               sx={{ 
                 display: { xs: 'flex', sm: 'none' },
                 alignItems: 'center',
                 textDecoration: 'none',
                 cursor: 'pointer'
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
           <Box sx={{ display: { xs: 'none', md: 'flex' }, flex: 1, justifyContent: 'center', px: 2 }}>
             <OperatorGlobalSearch />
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
               onChange={(e) => setSizing(e.target.value as 'dense' | 'compact' | 'comfortable')}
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
                   onChange={(e) => setPrimaryColor(e.target.value)}
                   style={{ width: 28, height: 28, border: 'none', background: 'none', padding: 0 }}
                   aria-label="Primary color"
                 />
               </label>
               <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                 <span style={{ fontSize: 12 }}>Secondary</span>
                 <input
                   type="color"
                   value={secondaryColor}
                   onChange={(e) => setSecondaryColor(e.target.value)}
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
               onChange={(newTheme: string) => setSelectedTheme(newTheme)}
             />
             <ColorSchemeControls />
           </Box>
         </Toolbar>
       </StyledAppBar>

    <AppTheme 
      themeId={selectedTheme}
      disableCustomTheme={false} 
      customVars={customVars}>
      <CssBaseline enableColorScheme />
      <Box sx={{ display: 'flex', height: '100vh' }}>
        <SideMenu menuItems={aiAgentMenuItems} />
        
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
            {children as any}
          </Stack>
        </Box>
      </Box>
    </AppTheme>
    </>
    </OperatorAuthGate>
  );
} 