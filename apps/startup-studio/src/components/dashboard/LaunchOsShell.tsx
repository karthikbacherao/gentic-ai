'use client';

import * as React from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import MenuIcon from '@mui/icons-material/Menu';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  dashboardAppMeta,
  dashboardIds,
  dashboardLockedTooltip,
  dashboardNav,
} from '@/cms/dashboard';
import type { AuthUser } from '@/lib/auth/types';
import { DashboardThemeProvider, launchOsColors } from '@/theme';

const DRAWER_WIDTH = 240;
const FRAME_HEIGHT = 56;
const CHROME = '#e8eaed';
const CHROME_BORDER = '#d0d4d9';

type StageStatus = 'locked' | 'active' | 'complete';

type Props = {
  children: React.ReactNode;
  user: AuthUser;
  stageStatusById?: Record<string, StageStatus>;
};

function NavList({
  stageStatusById,
  onNavigate,
}: {
  stageStatusById: Record<string, StageStatus>;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const items = dashboardNav.sections.flatMap((section) => section.items);

  return (
    <List dense id={dashboardIds.shell.nav} sx={{ px: 1, pt: 1 }}>
      {items.map((item) => {
        const status = stageStatusById[item.stageId] || 'locked';
        const locked = status === 'locked';
        const selected =
          pathname === item.path || pathname.startsWith(`${item.path}/`);
        const button = (
          <ListItemButton
            key={item.id}
            component={locked ? 'div' : Link}
            href={locked ? undefined : item.path}
            selected={selected}
            disabled={locked}
            onClick={locked ? undefined : onNavigate}
            sx={{
              borderRadius: 2,
              mb: 0.5,
              color: 'text.secondary',
              '&.Mui-selected': {
                bgcolor: launchOsColors.primarySoft,
                color: 'primary.main',
              },
            }}
          >
            <ListItemText
              primary={item.label}
              secondary={status === 'complete' ? 'Complete' : status === 'active' ? 'Active' : 'Locked'}
              primaryTypographyProps={{ fontWeight: selected ? 600 : 500, fontSize: '0.9rem' }}
            />
            {locked ? <LockOutlinedIcon fontSize="small" sx={{ ml: 1, opacity: 0.6 }} /> : null}
          </ListItemButton>
        );
        return locked ? (
          <Tooltip key={item.id} title={dashboardLockedTooltip} placement="right">
            <span>{button}</span>
          </Tooltip>
        ) : (
          button
        );
      })}
    </List>
  );
}

const DEFAULT_STAGE_STATUS: Record<string, StageStatus> = {
  founder_fit: 'active',
  ideation: 'locked',
  market_research: 'locked',
  validation: 'locked',
  hypothesis: 'locked',
  pretotyping: 'locked',
  mvp: 'locked',
};

export function LaunchOsShell({
  children,
  user,
  stageStatusById = DEFAULT_STAGE_STATUS,
}: Props) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const router = useRouter();
  const [loggingOut, setLoggingOut] = React.useState(false);
  // Keep nav in sync when layout re-fetches after stage locks (router.refresh),
  // and when client code asks for a progress re-sync.
  const [navStatus, setNavStatus] = React.useState(stageStatusById);
  React.useEffect(() => {
    setNavStatus(stageStatusById);
  }, [stageStatusById]);

  const refreshNavStatus = React.useCallback(async () => {
    try {
      const response = await fetch('/api/dashboard/progress', { credentials: 'same-origin' });
      if (!response.ok) return;
      const data = (await response.json()) as {
        stageStatusById?: Record<string, StageStatus>;
      };
      if (data.stageStatusById) setNavStatus(data.stageStatusById);
    } catch {
      /* ignore */
    }
  }, []);

  React.useEffect(() => {
    const onProgressChanged = () => {
      void refreshNavStatus();
    };
    window.addEventListener('launchos:stage-progress-changed', onProgressChanged);
    return () => {
      window.removeEventListener('launchos:stage-progress-changed', onProgressChanged);
    };
  }, [refreshNavStatus]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
      router.replace('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <DashboardThemeProvider>
    <Box
      id={dashboardIds.shell.root}
      sx={{
        minHeight: '100vh',
        bgcolor: 'background.default',
        color: 'text.primary',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <AppBar
        id={dashboardIds.shell.appBar}
        position="fixed"
        elevation={0}
        sx={{
          bgcolor: CHROME,
          color: 'text.primary',
          borderBottom: `1px solid ${CHROME_BORDER}`,
          backgroundImage: 'none',
          zIndex: (theme) => theme.zIndex.drawer + 1,
        }}
      >
        <Toolbar
          variant="dense"
          sx={{ minHeight: FRAME_HEIGHT, gap: 1, px: { xs: 1.5, md: 2 } }}
        >
          <IconButton
            id={dashboardIds.shell.navToggle}
            edge="start"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
            sx={{ display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.02em' }}>
            {dashboardAppMeta.productName}
          </Typography>
          <Box sx={{ flex: 1 }} />
          <Typography
            id={dashboardIds.shell.userMenu}
            variant="body2"
            color="text.secondary"
            sx={{ display: { xs: 'none', sm: 'block' } }}
          >
            {user.email}
          </Typography>
          <Button
            id={dashboardIds.shell.logout}
            size="small"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            Log out
          </Button>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          [`& .MuiDrawer-paper`]: {
            width: DRAWER_WIDTH,
            bgcolor: CHROME,
            borderRight: `1px solid ${CHROME_BORDER}`,
            backgroundImage: 'none',
          },
        }}
      >
        <Toolbar sx={{ minHeight: FRAME_HEIGHT }} />
        <NavList stageStatusById={navStatus} onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      <Box sx={{ display: 'flex', flex: 1, pt: `${FRAME_HEIGHT}px`, minHeight: 0 }}>
        <Box
          component="nav"
          aria-label="LaunchOS navigation"
          sx={{
            display: { xs: 'none', md: 'block' },
            width: DRAWER_WIDTH,
            flexShrink: 0,
            borderRight: `1px solid ${CHROME_BORDER}`,
            position: 'sticky',
            top: FRAME_HEIGHT,
            alignSelf: 'flex-start',
            height: `calc(100vh - ${FRAME_HEIGHT}px)`,
            bgcolor: CHROME,
          }}
        >
          <Box sx={{ px: 2, pt: 2, pb: 1 }}>
            <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: '0.04em' }}>
              NAVIGATION
            </Typography>
          </Box>
          <NavList stageStatusById={navStatus} />
        </Box>

        <Box
          component="main"
          sx={{
            flex: 1,
            minWidth: 0,
            p: { xs: 1.5, sm: 2, md: 2.5 },
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-start',
          }}
        >
          <Box
            sx={{
              width: '100%',
              maxWidth: 880,
              bgcolor: '#ffffff',
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'rgba(0,0,0,0.06)',
              boxShadow: '0 12px 40px -16px rgba(15, 23, 42, 0.18)',
              minHeight: { xs: 'calc(100vh - 88px)', md: 'calc(100vh - 100px)' },
              px: { xs: 2, sm: 3, md: 4 },
              py: { xs: 2.5, sm: 3, md: 4 },
            }}
          >
            {children}
          </Box>
        </Box>
      </Box>
    </Box>
    </DashboardThemeProvider>
  );
}
