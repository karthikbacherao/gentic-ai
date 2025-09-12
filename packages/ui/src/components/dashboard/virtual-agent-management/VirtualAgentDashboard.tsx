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
import AppNavbar from '../components/AppNavbar';
import Header from '../components/Header';
import MainGrid from '../components/MainGrid';
import SideMenu from '../components/SideMenu';
import OverviewDashboard from './pages/OverviewDashboard';
import AgentStudio from './pages/AgentStudio';
import AnalyticsPage from './pages/Analytics';
import SupervisorDashboard from './pages/SupervisorDashboard';
import Coaching from './pages/Coaching';
import Configuration from './pages/Configuration';
import AgentView from './pages/AgentView';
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
import Box from '@mui/material/Box';
import Select from '@mui/material/Select';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import SvgIcon from '@mui/material/SvgIcon';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import LightModeIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeIcon from '@mui/icons-material/DarkModeOutlined';
import PaletteIcon from '@mui/icons-material/PaletteOutlined';
import Slider from '@mui/material/Slider';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import { UserProvider, UserRole } from './context/UserContext';
import RoleSelector from './components/RoleSelector';
import { MenuItem as MenuItemType } from '../components/MenuContent';
import { usePathname } from 'next/navigation';
import {
  Dashboard,
  Build,
  Analytics,
  Psychology,
  Settings,
  SmartToy,
  SupervisorAccount,
  School,
  Tune,
  Support,
} from '@mui/icons-material';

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
          // copy from OutlinedInput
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
    <React.Fragment>
      <IconButton
        id="frame-color-mode-toggle"
        onClick={handleClick}
        color="primary"
        size="small"
        disableTouchRipple
        aria-controls={open ? 'color-scheme-menu' : undefined}
        aria-haspopup="true"
        aria-expanded={open ? 'true' : undefined}
      >
        {icon}
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        id="frame-color-mode-toggle"
        open={open}
        onClose={handleClose}
        onClick={handleClose}
        slotProps={{
          paper: {
            sx: {
              my: '4px',
            },
          },
        }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem selected={mode === 'system'} onClick={handleMode('system')}>
          System
        </MenuItem>
        <MenuItem selected={mode === 'light'} onClick={handleMode('light')}>
          Light
        </MenuItem>
        <MenuItem selected={mode === 'dark'} onClick={handleMode('dark')}>
          Dark
        </MenuItem>
      </Menu>
    </React.Fragment>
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

export default function VirtualAgentDashboard(props: { 
  disableCustomTheme?: boolean;
  userRole?: 'Ops Manager' | 'Supervisor' | 'Virtual Agent Manager' | 'IT/Dev';
}) {
  const pathname = usePathname();
  const [selectedTheme, setSelectedTheme] = React.useState('custom');
  const [sizing, setSizing] = React.useState<'dense' | 'compact' | 'comfortable'>('comfortable');
  const [primaryColor, setPrimaryColor] = React.useState('#1976d2');
  const [secondaryColor, setSecondaryColor] = React.useState('#9c27b0');
  const [borderRadius, setBorderRadius] = React.useState(8);
  
  // Default user role if not provided
  const initialRole: UserRole = props.userRole || 'Ops Manager';

  // Virtual Agent Management menu items
  const virtualAgentMenuItems: MenuItemType[] = [
    {
      name: 'Overview',
      url: '/virtual-agent-management',
      icon: <Dashboard />,
      section: 'Virtual Agent Management',
    },
    {
      name: 'Agent Studio',
      url: '/virtual-agent-management/studio',
      icon: <Build />,
      section: 'Virtual Agent Management',
    },
    {
      name: 'Agent Analytics',
      url: '/virtual-agent-management/analytics',
      icon: <Analytics />,
      section: 'Virtual Agent Management',
    },
    {
      name: 'Supervisor Dashboard',
      url: '/virtual-agent-management/supervisor',
      icon: <SupervisorAccount />,
      section: 'Virtual Agent Management',
    },
    {
      name: 'Performance & Coaching',
      url: '/virtual-agent-management/coaching',
      icon: <School />,
      section: 'Virtual Agent Management',
    },
    {
      name: 'Agent Assist Configuration',
      url: '/virtual-agent-management/configuration',
      icon: <Tune />,
      section: 'Virtual Agent Management',
    },
    {
      name: 'Agent View (CSR Panel)',
      url: '/virtual-agent-management/agent-view',
      icon: <Support />,
      section: 'Virtual Agent Management',
    },
    {
      name: 'Agent Training',
      url: '/virtual-agent-management/training',
      icon: <Psychology />,
      section: 'Virtual Agent Management',
    },
    {
      name: 'Agent Settings',
      url: '/virtual-agent-management/settings',
      icon: <Settings />,
      section: 'Virtual Agent Management',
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
               aria-label="Virtual Agent Management"
               startIcon={<SmartToyIcon />}
               component="a"
               sx={{ display: { xs: 'none', sm: 'flex' } }}
             >
              Virtual Agent Management & Agent Assist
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
      disableCustomTheme={selectedTheme === "material2"} 
      customVars={customVars}
      {...props} 
      themeComponents={xThemeComponents}>
      <CssBaseline enableColorScheme />
      <UserProvider initialRole={initialRole}>
        <Box sx={{ display: 'flex' }}>
          <SideMenu menuItems={virtualAgentMenuItems} />
          <AppNavbar />
          {/* Main content */}
          <Box
            component="main"
            sx={(theme) => ({
              flexGrow: 1,
              backgroundColor: theme.vars
                ? `rgba(${theme.vars.palette.background.defaultChannel} / 1)`
                : alpha(theme.palette.background.default, 1),
              overflow: 'auto',
            })}
          >
            <Stack
              spacing={2}
              sx={{
                alignItems: 'center',
                mx: 3,
                pb: 5,
                mt: { xs: 8, md: 0 },
              }}
            >
                                {pathname.includes('/studio') ? <AgentStudio /> :
                   pathname.includes('/analytics') ? <AnalyticsPage /> :
                   pathname.includes('/supervisor') ? <SupervisorDashboard /> :
                   pathname.includes('/coaching') ? <Coaching /> :
                   pathname.includes('/configuration') ? <Configuration /> :
                   pathname.includes('/agent-view') ? <AgentView /> :
                   <OverviewDashboard />}
            </Stack>
          </Box>
        </Box>
        {/* Role Selector for Testing */}
        <RoleSelector />
      </UserProvider>
    </AppTheme>
    </>
  );
} 