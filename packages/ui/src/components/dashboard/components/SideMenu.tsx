// @ts-nocheck
"use client";

import * as React from 'react';
import { styled } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import MuiDrawer, { drawerClasses } from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import SelectContent from './SelectContent';
import MenuContent, { MenuItem } from './MenuContent';
import CardAlert from './CardAlert';
import OptionsMenu from './OptionsMenu';

const drawerWidth = 240;

const Drawer = styled(MuiDrawer)({
  width: drawerWidth,
  flexShrink: 0,
  boxSizing: 'border-box',
  mt: 10,
  [`& .${drawerClasses.paper}`]: {
    width: drawerWidth,
    boxSizing: 'border-box',
  },
});

export interface SideMenuProps {
  menuItems?: MenuItem[];
  defaultMenuItems?: MenuItem[];
  showUserProfile?: boolean;
  websites?: { id: string; url: string }[];
  selectedWebsiteId?: string;
  onSelectWebsite?: (id: string) => void;
  onAddWebsite?: () => void;
  tenants?: { id: string; label: string; subtitle?: string }[];
  selectedTenantId?: string;
  onSelectTenant?: (id: string) => void;
  // New optional sections
  showSelectSection?: boolean; // default true
  selectSectionContent?: React.ReactNode; // override SelectContent
  showOfferSection?: boolean; // default true
  offerSectionContent?: React.ReactNode; // override default CardAlert
  userProfile?: {
    name: string;
    email: string;
    avatar?: string;
    role?: string;
    tenantId?: string;
  };
  onLogout?: () => void;
}

export default function SideMenu({ 
  menuItems, 
  defaultMenuItems, 
  showUserProfile = true,
  websites = [],
  selectedWebsiteId,
  onSelectWebsite,
  onAddWebsite,
  tenants = [],
  selectedTenantId,
  onSelectTenant,
  showSelectSection = true,
  selectSectionContent,
  showOfferSection = true,
  offerSectionContent,
  userProfile = {
    name: 'John Doe',
    email: 'john@doe.com',
    avatar: '/static/images/avatar/7.jpg'
  },
  onLogout
}: SideMenuProps) {
  return (
    <Drawer
      variant="permanent"
      sx={{
        display: { xs: 'none', md: 'block' },
        [`& .${drawerClasses.paper}`]: {
          backgroundColor: 'background.paper',
        },
      }}
    >
      {showSelectSection && (
        <Box
          sx={{
            display: 'flex',
            mt: 'calc(var(--template-frame-height, 0px) + 4px)',
            p: 1.5,
          }}
        >
          {selectSectionContent ?? (
            <SelectContent 
              websites={websites}
              selectedWebsiteId={selectedWebsiteId}
              onSelectWebsite={onSelectWebsite}
              onAddWebsite={onAddWebsite}
              tenants={tenants}
              selectedTenantId={selectedTenantId}
              onSelectTenant={onSelectTenant}
            />
          )}
        </Box>
      )}
      {showSelectSection && <Divider />}
      <Box
        sx={{
          overflow: 'auto',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <MenuContent menuItems={menuItems} defaultMenuItems={defaultMenuItems} />
        {showOfferSection && (
          offerSectionContent ?? <CardAlert />
        )}
      </Box>
      {showUserProfile && (
        <Stack
          direction="row"
          sx={{
            p: 2,
            gap: 1,
            alignItems: 'center',
            borderTop: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Avatar
            sizes="small"
            alt={userProfile.name}
            src={userProfile.avatar}
            sx={{ 
              width: 36, 
              height: 36,
              bgcolor: userProfile.avatar ? 'transparent' : 'primary.main',
              color: userProfile.avatar ? 'inherit' : 'primary.contrastText',
              fontSize: '0.875rem',
              fontWeight: 600
            }}
          >
            {!userProfile.avatar && userProfile.name
              ? userProfile.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
              : null
            }
          </Avatar>
          <Box sx={{ mr: 'auto', minWidth: 0, flex: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 500, lineHeight: '16px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {userProfile.name}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
              {userProfile.email}
            </Typography>
            {userProfile.role && (
              <Typography variant="caption" sx={{ color: 'primary.main', fontSize: '0.7rem', fontWeight: 500 }}>
                {userProfile.role.toUpperCase()}
              </Typography>
            )}
          </Box>
          <OptionsMenu onLogout={onLogout} />
        </Stack>
      )}
    </Drawer>
  );
}
