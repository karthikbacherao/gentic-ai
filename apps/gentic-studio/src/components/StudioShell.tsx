'use client';

import * as React from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import MenuIcon from '@mui/icons-material/Menu';
import AppsOutlinedIcon from '@mui/icons-material/AppsOutlined';
import AddBoxOutlinedIcon from '@mui/icons-material/AddBoxOutlined';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { studioAppMeta, studioNav } from '@/cms/studio';

const DRAWER_WIDTH = 232;
const FRAME_HEIGHT = 56;
const CHROME = '#e8eaed';
const CHROME_BORDER = '#d0d4d9';

const iconById: Record<string, React.ReactNode> = {
  home: <AppsOutlinedIcon fontSize="small" />,
  new: <AddBoxOutlinedIcon fontSize="small" />,
};

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const items = studioNav.sections.flatMap((section) => section.items);

  return (
    <List dense sx={{ px: 1, pt: 1 }}>
      {items.map((item) => {
        const selected =
          item.path === '/'
            ? pathname === '/'
            : pathname === item.path || pathname.startsWith(`${item.path}/`);
        return (
          <ListItemButton
            key={item.id}
            component={Link}
            href={item.path}
            selected={selected}
            onClick={onNavigate}
            sx={{
              borderRadius: 2,
              mb: 0.5,
              color: 'text.secondary',
              '&.Mui-selected': {
                bgcolor: 'rgba(15, 118, 110, 0.12)',
                color: 'primary.main',
                '& .MuiListItemIcon-root': { color: 'primary.main' },
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
              {iconById[item.id] || <AppsOutlinedIcon fontSize="small" />}
            </ListItemIcon>
            <ListItemText
              primary={item.label}
              primaryTypographyProps={{ fontWeight: selected ? 600 : 500, fontSize: '0.9rem' }}
            />
          </ListItemButton>
        );
      })}
    </List>
  );
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ px: 2, pt: 2, pb: 1 }}>
        <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: '0.04em' }}>
          NAVIGATION
        </Typography>
      </Box>
      <NavList onNavigate={onNavigate} />
      <Box sx={{ flex: 1 }} />
      <Box sx={{ p: 2, borderTop: `1px solid ${CHROME_BORDER}` }}>
        <Typography variant="caption" color="text.secondary">
          {studioAppMeta.tagline}
        </Typography>
      </Box>
    </Box>
  );
}

export default function StudioShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: CHROME,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <AppBar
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
            edge="start"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
            sx={{ display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography
            component={Link}
            href="/"
            variant="h6"
            sx={{
              textDecoration: 'none',
              color: 'inherit',
              fontWeight: 700,
              letterSpacing: '-0.02em',
            }}
          >
            {studioAppMeta.productName}
          </Typography>
          <Box sx={{ flex: 1 }} />
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ display: { xs: 'none', sm: 'block' } }}
          >
            Agent-native builder
          </Typography>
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
        <SideNav onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      <Box
        sx={{
          display: 'flex',
          flex: 1,
          pt: `${FRAME_HEIGHT}px`,
          minHeight: 0,
        }}
      >
        <Box
          component="nav"
          aria-label="Studio navigation"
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
          <SideNav />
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
              maxWidth: 1120,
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
  );
}
