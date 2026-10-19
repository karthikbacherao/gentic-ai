'use client';

import * as React from 'react';
import { styled, useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import MuiDrawer, { drawerClasses } from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import MenuContent, { type ShellMenuItem } from './MenuContent';
import { starterIds, starterShellCopy } from '@/cms/starter';

const drawerWidth = 240;

const Drawer = styled(MuiDrawer)({
  width: drawerWidth,
  flexShrink: 0,
  boxSizing: 'border-box',
  [`& .${drawerClasses.paper}`]: {
    width: drawerWidth,
    boxSizing: 'border-box',
  },
});

export type UserProfile = {
  name: string;
  email: string;
  avatar?: string;
  role?: string;
  tenantId?: string;
};

export type SideMenuProps = {
  menuItems: ShellMenuItem[];
  userProfile?: UserProfile;
  variant?: 'permanent' | 'temporary';
  open?: boolean;
  onClose?: () => void;
  onLogout?: () => void;
};

function ProfileFooter({
  userProfile,
  onLogout,
}: {
  userProfile: UserProfile;
  onLogout?: () => void;
}) {
  const initials = userProfile.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <Stack
      direction="row"
      sx={{ p: 2, gap: 1, alignItems: 'center', borderTop: '1px solid', borderColor: 'divider' }}
    >
      <Avatar
        alt={userProfile.name}
        src={userProfile.avatar}
        sx={{ width: 36, height: 36, bgcolor: 'primary.main', fontSize: '0.875rem', fontWeight: 600 }}
      >
        {initials}
      </Avatar>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {userProfile.name}
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
          {userProfile.email}
        </Typography>
        {userProfile.role ? (
          <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 500 }}>
            {userProfile.role.toUpperCase()}
          </Typography>
        ) : null}
        {userProfile.tenantId ? (
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
            {userProfile.tenantId}
          </Typography>
        ) : null}
        {onLogout ? (
          <Button
            id={starterIds.shell.logout}
            onClick={onLogout}
            size="small"
            sx={{ mt: 0.5, px: 0, minWidth: 0, justifyContent: 'flex-start' }}
          >
            {starterShellCopy.logoutLabel}
          </Button>
        ) : null}
      </Box>
    </Stack>
  );
}

export default function SideMenu({
  menuItems,
  userProfile,
  variant = 'permanent',
  open = true,
  onClose,
  onLogout,
}: SideMenuProps) {
  const theme = useTheme();
  const paper = (
    <>
      <Box sx={{ overflow: 'auto', height: '100%', display: 'flex', flexDirection: 'column', pt: 1 }}>
        <MenuContent menuItems={menuItems} />
      </Box>
      {userProfile ? <ProfileFooter userProfile={userProfile} onLogout={onLogout} /> : null}
    </>
  );

  if (variant === 'temporary') {
    return (
      <MuiDrawer
        variant="temporary"
        open={open}
        onClose={onClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          [`& .${drawerClasses.paper}`]: { width: drawerWidth, boxSizing: 'border-box' },
        }}
      >
        {paper}
      </MuiDrawer>
    );
  }

  return (
    <Drawer
      variant="permanent"
      sx={{
        display: { xs: 'none', md: 'block' },
        [`& .${drawerClasses.paper}`]: {
          backgroundColor: theme.palette.background.paper,
          top: 'var(--template-frame-height, 56px)',
          height: 'calc(100vh - var(--template-frame-height, 56px))',
        },
      }}
    >
      {paper}
    </Drawer>
  );
}
