// @ts-nocheck
"use client";
import * as React from 'react';
import { alpha } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Link from '@mui/material/Link';
import AppNavbar from '../components/AppNavbar';
import SideMenu from '../components/SideMenu';
import type { MenuItem as SideMenuItem } from '../components/MenuContent';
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
import Slider from '@mui/material/Slider';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import LightModeIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeIcon from '@mui/icons-material/DarkModeOutlined';
import PaletteIcon from '@mui/icons-material/PaletteOutlined';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import DescriptionIcon from '@mui/icons-material/Description';
import WarningIcon from '@mui/icons-material/Warning';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import SettingsIcon from '@mui/icons-material/Settings';
import HelpIcon from '@mui/icons-material/Help';
import EventIcon from '@mui/icons-material/Event';
import ReceiptIcon from '@mui/icons-material/Receipt';
import BookIcon from '@mui/icons-material/Book';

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
    light: <LightModeIcon />, dark: <DarkModeIcon />,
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
        slotProps={{ paper: { sx: { my: '4px' } } }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem selected={mode === 'system'} onClick={handleMode('system')}>System</MenuItem>
        <MenuItem selected={mode === 'light'} onClick={handleMode('light')}>Light</MenuItem>
        <MenuItem selected={mode === 'dark'} onClick={handleMode('dark')}>Dark</MenuItem>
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
        '& .MuiSelect-select': { pl: { sm: 1.5 } },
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

export interface RegulatoryComplianceDashboardProps {
  children: React.ReactNode;
  title?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  disableCustomTheme?: boolean;
}

// Regulatory Compliance Menu Items
const regulatoryComplianceMenuItems: SideMenuItem[] = [
  {
    name: 'Dashboard',
    url: '/regulatory-compliance',
    icon: <HomeRoundedIcon />,
    section: 'Compliance'
  },
  {
    name: 'Onboarding',
    url: '/regulatory-compliance/onboarding',
    icon: <AssignmentIcon />,
    section: 'Compliance',
  },
  {
    name: 'Meetings Management',
    url: '/regulatory-compliance/meetings',
    icon: <EventIcon />,
    section: 'Compliance',
  },
  {
    name: 'ROC Filings',
    url: '/regulatory-compliance/roc-filings',
    icon: <DescriptionIcon />,
    section: 'Compliance',
  },
  {
    name: 'Tax Compliance',
    url: '/regulatory-compliance/tax-compliance',
    icon: <ReceiptIcon />,
    section: 'Compliance',
  },
  {
    name: 'Statutory Records',
    url: '/regulatory-compliance/statutory-records',
    icon: <BookIcon />,
    section: 'Compliance',
  },
  /*
  {
    name: 'Compliance Calendar',
    url: '/regulatory-compliance/calendar',
    icon: <CalendarTodayIcon />,
    section: 'Compliance',
  },
  {
    name: 'Document Management',
    url: '/regulatory-compliance/documents',
    icon: <DescriptionIcon />,
    section: 'Compliance',
  },
  {
    name: 'Risk Assessment',
    url: '/regulatory-compliance/risk-assessment',
    icon: <WarningIcon />,
    section: 'Compliance',
  },
  {
    name: 'Reports & Analytics',
    url: '/regulatory-compliance/reports',
    icon: <AnalyticsIcon />,
    section: 'Compliance',
  },
  */
  {
    name: 'Settings',
    url: '/regulatory-compliance/settings',
    icon: <SettingsIcon />,
    section: 'Settings'
  },
  {
    name: 'Help & Support',
    url: '/regulatory-compliance/support',
    icon: <HelpIcon />,
    section: 'Settings'
  }
];

export default function RegulatoryComplianceDashboard({
  children,
  title,
  breadcrumbs,
  disableCustomTheme = false,
}: RegulatoryComplianceDashboardProps) {
  const [selectedTheme, setSelectedTheme] = React.useState('base');
  const [sizing, setSizing] = React.useState<'dense' | 'compact' | 'comfortable'>('dense');
  const [primaryColor, setPrimaryColor] = React.useState('#1976d2');
  const [secondaryColor, setSecondaryColor] = React.useState('#9c27b0');
  const [borderRadius, setBorderRadius] = React.useState(8);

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
               aria-label="Gentic"
               startIcon={<ArrowBackRoundedIcon />}
               component="a"
               sx={{ display: { xs: 'none', sm: 'flex' } }}
             >
              Regulatory Compliance Dashboard
             </Button>
             <IconButton
               size="small"
               aria-label="Back to templates"
               component="a"
               sx={{ display: { xs: 'auto', sm: 'none' } }}
             >
               <ArrowBackRoundedIcon />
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
      themeComponents={xThemeComponents}>
      <CssBaseline enableColorScheme />
                        <Box sx={{ display: 'flex' }}>
                    <SideMenu menuItems={regulatoryComplianceMenuItems} />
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
              alignItems: 'stretch',
              mx: 3,
              pb: 5,
              mt: { xs: 8, md: 0 },
            }}
          >
            {/* Header Section */}
            {(title || breadcrumbs) && (
              <Box sx={{ pt: 2 }}>
                {breadcrumbs && breadcrumbs.length > 0 && (
                  <Breadcrumbs
                    aria-label="breadcrumb"
                    sx={{
                      mb: 1,
                      '& .MuiBreadcrumbs-ol': {
                        fontSize: '0.875rem',
                      },
                    }}
                  >
                    {breadcrumbs.map((crumb, index) => (
                      <Link
                        key={index}
                        color={index === breadcrumbs.length - 1 ? 'text.primary' : 'inherit'}
                        href={crumb.href}
                        underline="hover"
                        sx={{
                          fontSize: '0.875rem',
                          fontWeight: index === breadcrumbs.length - 1 ? 600 : 400,
                        }}
                      >
                        {crumb.label}
                      </Link>
                    ))}
                  </Breadcrumbs>
                )}

              </Box>
            )}

            {/* Main Content */}
            <Box sx={{ flexGrow: 1 }}>
              {children}
            </Box>
          </Stack>
        </Box>
      </Box>
    </AppTheme>
    </>
  );
} 