'use client';

import * as React from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import { alpha, styled } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import Image from 'next/image';
import SideMenu, { type UserProfile } from './SideMenu';
import ThemeAppearanceControls from './ThemeAppearanceControls';
import ColorSchemeControls from './ColorSchemeControls';
import type { ShellMenuItem } from './MenuContent';

export type DashboardLayoutProps = {
  children: React.ReactNode;
  menuItems: ShellMenuItem[];
  logoHref?: string;
  userProfile?: UserProfile;
  onLogout?: () => void;
};

const StyledAppBar = styled(AppBar)(({ theme }) => ({
  position: 'fixed',
  borderBottom: '1px solid',
  borderColor: theme.palette.divider,
  backgroundColor: theme.palette.background.paper,
  color: theme.palette.text.primary,
  boxShadow: 'none',
  backgroundImage: 'none',
  zIndex: theme.zIndex.drawer + 1,
  'html:has(&)': {
    '--template-frame-height': '56px',
  },
}));

export default function DashboardLayout({
  children,
  menuItems,
  logoHref = '/',
  userProfile,
  onLogout,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <>
      <StyledAppBar>
        <Toolbar
          variant="dense"
          disableGutters
          sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', px: 1, gap: 1, minHeight: 'var(--template-frame-height)' }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              sx={{ display: { xs: 'inline-flex', md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
            <Box component="a" href={logoHref} sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
              <Image src="/gentic-logo.png" alt="Gentic" width={120} height={36} style={{ objectFit: 'contain' }} />
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
            <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
              <ThemeAppearanceControls showColorScheme={false} />
            </Box>
            <ColorSchemeControls />
          </Box>
        </Toolbar>
      </StyledAppBar>

      <SideMenu
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        menuItems={menuItems}
        userProfile={userProfile}
        onLogout={onLogout}
      />

      <Box sx={{ display: 'flex', minHeight: '100vh', pt: 'var(--template-frame-height)' }}>
        <SideMenu menuItems={menuItems} userProfile={userProfile} onLogout={onLogout} />
        <Box
          component="main"
          sx={(theme) => ({
            flexGrow: 1,
            backgroundColor: alpha(theme.palette.background.default, 1),
            overflow: 'auto',
            minWidth: 0,
            px: { xs: 2, sm: 3 },
            pb: 4,
            pt: 3,
          })}
        >
          {children}
        </Box>
      </Box>
    </>
  );
}
