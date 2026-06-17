// @ts-nocheck
"use client";

import * as React from 'react';
import { alpha } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import { AppTheme } from '@repo/themes/common';
import { styled, useColorScheme } from '@mui/material/styles';
import Tooltip from '@mui/material/Tooltip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import IconButton from '@mui/material/IconButton';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Divider from '@mui/material/Divider';
import Select from '@mui/material/Select';
import InputAdornment from '@mui/material/InputAdornment';
import Slider from '@mui/material/Slider';
import TextField from '@mui/material/TextField';
import Avatar from '@mui/material/Avatar';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import {
  LightModeOutlined,
  DarkModeOutlined,
  PaletteOutlined,
  LogoutRounded,
  Search as SearchIcon,
} from '@mui/icons-material';
import Image from 'next/image';
import SideMenu from '../components/dashboard/components/SideMenu';

type MenuItemType = {
  name: string;
  url: string;
  icon: React.ReactNode;
  section: string;
  children?: MenuItemType[];
  subItem?: boolean;
};

export type DashboardLayoutProps = {
  children: React.ReactNode;
  menuItems: MenuItemType[];
  logoHref?: string;
  websites?: { id: string; url: string }[];
  selectedWebsiteId?: string;
  onSelectWebsite?: (id: string) => void;
  onAddWebsite?: () => void;
  tenants?: { id: string; label: string; subtitle?: string }[];
  selectedTenantId?: string;
  onSelectTenant?: (id: string) => void;
  userProfile?: {
    name: string;
    email: string;
    avatar?: string;
    role?: string;
    tenantId?: string;
  };
  onLogout?: () => void;
  debug?: boolean;
  appBarVariant?: 'minimal' | 'production';
  onSearch?: (query: string) => void;
  searchPlaceholder?: string;
  showWorkspaceSwitcher?: boolean;
};

const StyledAppBar = styled(AppBar)(({ theme }) => ({
  position: 'fixed',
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
    '--template-frame-height': '56px',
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
  const handleClose = () => setAnchorEl(null);
  const handleMode = (targetMode: string) => () => {
    setMode(targetMode as any);
    handleClose();
  };

  if (!mode) return null;
  const icon = { light: <LightModeOutlined />, dark: <DarkModeOutlined />, system: <LightModeOutlined /> }[mode || 'light'];

  return (
    <>
      <Tooltip title="Toggle color mode">
        <IconButton onClick={handleClick} size="small" aria-controls={open ? 'color-mode-menu' : undefined} aria-haspopup="true" aria-expanded={open ? 'true' : undefined} data-screenshot="toggle-mode">
          {icon}
        </IconButton>
      </Tooltip>
      <Menu id="color-mode-menu" anchorEl={anchorEl} open={open} onClose={handleClose}>
        <MenuItem onClick={handleMode('light')}>
          <LightModeOutlined sx={{ mr: 1 }} /> Light
        </MenuItem>
        <MenuItem onClick={handleMode('dark')}>
          <DarkModeOutlined sx={{ mr: 1 }} /> Dark
        </MenuItem>
      </Menu>
    </>
  );
}

const THEME_OPTIONS = [
  { value: 'material', label: 'Material Theme' },
  { value: 'base', label: 'Base Theme' },
  { value: 'grayscale', label: 'Grayscale Theme' },
  { value: 'gradient', label: 'Gradient Modern Theme' },
  { value: 'dashboard', label: 'Dashboard Theme' },
  { value: 'radix', label: 'Radix Theme' },
  { value: 'shadcn', label: 'Shadcn Theme' },
] as const;

function ThemeSelector({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.only('xs'));
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);

  if (isXs) {
    return (
      <>
        <Tooltip title="Select theme">
          <IconButton
            size="small"
            onClick={(event) => setAnchorEl(event.currentTarget)}
            aria-label="Select theme"
            aria-controls={open ? 'theme-select-menu' : undefined}
            aria-haspopup="true"
            aria-expanded={open ? 'true' : undefined}
          >
            <PaletteOutlined />
          </IconButton>
        </Tooltip>
        <Menu id="theme-select-menu" anchorEl={anchorEl} open={open} onClose={() => setAnchorEl(null)}>
          {THEME_OPTIONS.map((option) => (
            <MenuItem
              key={option.value}
              selected={value === option.value}
              onClick={() => {
                onChange(option.value);
                setAnchorEl(null);
              }}
            >
              {option.label}
            </MenuItem>
          ))}
        </Menu>
      </>
    );
  }

  return (
    <Select
      size="small"
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      sx={{
        minWidth: 176,
        '& .MuiSelect-select': {
          pl: 1.5,
        },
      }}
    >
      {THEME_OPTIONS.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </Select>
  );
}

function ProductionUserMenu({
  userProfile,
  onLogout,
}: {
  userProfile: NonNullable<DashboardLayoutProps['userProfile']>;
  onLogout?: () => void;
}) {
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);
  const initials = (userProfile.name?.trim()?.charAt(0) || userProfile.email.charAt(0) || '?').toUpperCase();

  return (
    <>
      <Tooltip title="Account">
        <IconButton
          size="small"
          onClick={(event) => setAnchorEl(event.currentTarget)}
          aria-controls={open ? 'gentic-user-menu' : undefined}
          aria-haspopup="true"
          aria-expanded={open ? 'true' : undefined}
          aria-label="Open account menu"
        >
          <Avatar src={userProfile.avatar} sx={{ width: 32, height: 32, fontSize: 14 }}>
            {initials}
          </Avatar>
        </IconButton>
      </Tooltip>
      <Menu id="gentic-user-menu" anchorEl={anchorEl} open={open} onClose={() => setAnchorEl(null)}>
        <MenuItem disabled sx={{ flexDirection: 'column', alignItems: 'flex-start', opacity: 1 }}>
          <Box component="span" sx={{ fontWeight: 600 }}>
            {userProfile.name || 'User'}
          </Box>
          <Box component="span" sx={{ fontSize: 12, color: 'text.secondary' }}>
            {userProfile.email}
          </Box>
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            setAnchorEl(null);
            onLogout?.();
          }}
        >
          <LogoutRounded sx={{ mr: 1 }} fontSize="small" />
          Log out
        </MenuItem>
      </Menu>
    </>
  );
}

export default function DashboardLayout({
  children,
  menuItems,
  logoHref = '/',
  websites = [],
  selectedWebsiteId,
  onSelectWebsite,
  onAddWebsite,
  tenants = [],
  selectedTenantId,
  onSelectTenant,
  userProfile,
  onLogout,
  debug = true,
  appBarVariant = 'minimal',
  onSearch,
  searchPlaceholder = 'Search…',
  showWorkspaceSwitcher = true,
}: DashboardLayoutProps) {
  const [sizing, setSizing] = React.useState<'dense' | 'compact' | 'comfortable'>('compact');
  const [primaryColor, setPrimaryColor] = React.useState('#1976d2');
  const [secondaryColor, setSecondaryColor] = React.useState('#9c27b0');
  const [borderRadius, setBorderRadius] = React.useState(8);
  const [selectedTheme, setSelectedTheme] = React.useState('dashboard');
  const [searchQuery, setSearchQuery] = React.useState('');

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
        <Toolbar variant="dense" disableGutters sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', p: '4px 8px', gap: 1, minHeight: 'var(--template-frame-height)' }}>
          <Box sx={{ width: { xs: 'auto', sm: 0 }, '& > *': { width: 'max-content' }, display: 'flex', alignItems: 'center' }}>
            <Box component="a" href={logoHref} sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', textDecoration: 'none', cursor: 'pointer' }}>
              <Image src="/gentic-logo.png" alt="Gentic Logo" width={120} height={40} style={{ objectFit: 'contain' }} />
            </Box>
            <Box component="a" href={logoHref} sx={{ display: { xs: 'flex', sm: 'none' }, alignItems: 'center', textDecoration: 'none', cursor: 'pointer' }}>
              <Image src="/gentic-logo.png" alt="Gentic Logo" width={120} height={36} style={{ objectFit: 'contain' }} />
            </Box>
          </Box>
          {appBarVariant === 'production' ? (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 1,
                flex: 1,
                minWidth: 0,
              }}
            >
              {onSearch ? (
                <TextField
                  id="gentic-appbar-search"
                  size="small"
                  placeholder={searchPlaceholder}
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    onSearch(event.target.value);
                  }}
                  sx={{ maxWidth: 360, flex: 1, display: { xs: 'none', md: 'flex' } }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon fontSize="small" />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              ) : null}
              {userProfile ? <ProductionUserMenu userProfile={userProfile} onLogout={onLogout} /> : null}
            </Box>
          ) : debug ? (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'flex-end',
                flexWrap: 'wrap',
                gap: 1,
                width: { xs: '100%', sm: 'auto' },
                '& > *': { flexShrink: 0 },
              }}
            >
              <Select size="small" value={sizing} onChange={(e) => setSizing(e.target.value as any)} sx={{ minWidth: 96 }} startAdornment={<InputAdornment position="start" sx={{ display: { sm: 'none' } }}><PaletteOutlined fontSize="small" color="primary" /></InputAdornment>}>
                <MenuItem value="dense">Dense</MenuItem>
                <MenuItem value="compact">Compact</MenuItem>
                <MenuItem value="comfortable">Comfortable</MenuItem>
              </Select>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 11 }}>Primary</span>
                  <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} style={{ width: 24, height: 24, border: 'none', background: 'none', padding: 0 }} aria-label="Primary color" />
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 11 }}>Secondary</span>
                  <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} style={{ width: 24, height: 24, border: 'none', background: 'none', padding: 0 }} aria-label="Secondary color" />
                </label>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 110, maxWidth: 160 }}>
                <span style={{ fontSize: 11, marginRight: 6 }}>Radius</span>
                <Slider size="small" min={0} max={32} step={1} value={borderRadius} onChange={(_, v) => setBorderRadius(Number(v))} valueLabelDisplay="off" sx={{ width: 72, mx: 1 }} aria-label="Border radius" />
                <span style={{ fontSize: 11, minWidth: 20, textAlign: 'right' }}>{borderRadius}px</span>
              </Box>
              <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />
              <ThemeSelector value={selectedTheme} onChange={(v: string) => setSelectedTheme(v)} />
              <ColorSchemeControls />
              {userProfile && onLogout && (
                <>
                  <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />
                  <Tooltip title="Logout">
                    <IconButton onClick={onLogout} size="small" color="error">
                      <LogoutRounded />
                    </IconButton>
                  </Tooltip>
                </>
              )}
            </Box>
          ) : (
            <Box />
          )}
        </Toolbar>
      </StyledAppBar>

      <AppTheme themeId={selectedTheme} disableCustomTheme={false} customVars={customVars}>
        <CssBaseline enableColorScheme />
        <Box sx={{ display: 'flex', height: '100vh', pt: 'var(--template-frame-height)' }}>
          <SideMenu 
            menuItems={menuItems} 
            websites={websites}
            showSelectSection={showWorkspaceSwitcher}
            showOfferSection={false}
            selectedWebsiteId={selectedWebsiteId}
            onSelectWebsite={onSelectWebsite}
            onAddWebsite={onAddWebsite}
            tenants={tenants}
            selectedTenantId={selectedTenantId}
            onSelectTenant={onSelectTenant}
            userProfile={userProfile}
            onLogout={onLogout}
          />
          <Box component="main" sx={(theme) => ({ flexGrow: 1, backgroundColor: theme.vars ? `rgba(${theme.vars.palette.background.defaultChannel} / 1)` : alpha(theme.palette.background.default, 1), overflow: 'auto', height: '100vh', display: 'flex', flexDirection: 'column', minWidth: 0 })}>
            <Stack spacing={2} sx={{ flex: 1, px: { xs: 2, sm: 3 }, pb: 4, mt: 0, pt: 5, width: '100%', overflowY: 'auto', overflowX: 'hidden', minHeight: 0, boxSizing: 'border-box' }}>
              {children}
            </Stack>
          </Box>
        </Box>
      </AppTheme>
    </>
  );
}


