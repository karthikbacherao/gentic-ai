"use client";

import React from 'react';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Collapse from '@mui/material/Collapse';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import { OptionsMenu } from '@repo/ui/dashboard';
import { usePathname, useRouter } from 'next/navigation';

const DRAWER_WIDTH = 240;

interface MenuItemType {
  name: string;
  url: string;
  icon: React.ReactNode;
  section: string;
  children?: MenuItemType[];
  subItem?: boolean;
}

interface SideMenuProps {
  menuItems: MenuItemType[];
  userProfile?: {
    name: string;
    email: string;
    avatar?: string;
    role?: string;
  };
  onLogout?: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export default function SideMenu({
  menuItems,
  userProfile,
  onLogout,
  mobileOpen = false,
  onMobileClose,
}: SideMenuProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [expandedMap, setExpandedMap] = React.useState<Record<string, boolean>>({});

  React.useEffect(() => {
    const newExpandedMap: Record<string, boolean> = {};

    menuItems.forEach((item) => {
      if (item.children && item.children.length > 0) {
        const hasActiveChild = item.children.some(
          (child) => pathname === child.url || pathname.startsWith(`${child.url}/`),
        );

        if (hasActiveChild) {
          newExpandedMap[item.name] = true;
        }
      }
    });

    setExpandedMap((prev) => ({ ...prev, ...newExpandedMap }));
  }, [pathname, menuItems]);

  React.useEffect(() => {
    onMobileClose?.();
  }, [pathname, onMobileClose]);

  const handleItemClick = (item: MenuItemType) => {
    if (item.children && item.children.length > 0) {
      setExpandedMap((prev) => ({
        ...prev,
        [item.name]: !prev[item.name],
      }));
    } else {
      router.push(item.url);
      onMobileClose?.();
    }
  };

  const isItemSelected = (url: string) => {
    if (pathname === url) return true;

    if (pathname.startsWith(`${url}/`)) {
      const hasMoreSpecificRoute = menuItems.some(
        (item) =>
          item.url !== url &&
          item.url.startsWith(`${url}/`) &&
          pathname.startsWith(item.url),
      );

      return !hasMoreSpecificRoute;
    }

    return false;
  };

  const renderMenuItem = (item: MenuItemType, isSubItem = false, level = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const expanded = expandedMap[item.name] || false;
    const selected = isItemSelected(item.url);

    return (
      <React.Fragment key={item.name}>
        <ListItem
          disablePadding
          sx={{
            display: 'block',
            pl: level * 1.5,
          }}
        >
          <ListItemButton
            selected={selected}
            onClick={() => handleItemClick(item)}
            sx={{
              minHeight: 44,
              justifyContent: hasChildren ? 'space-between' : 'flex-start',
              px: 2,
              py: 0.75,
              '&.Mui-selected': {
                backgroundColor: (theme) =>
                  theme.palette.mode === 'light'
                    ? 'rgba(25, 118, 210, 0.08)'
                    : 'rgba(144, 202, 249, 0.12)',
                color: (theme) =>
                  theme.palette.mode === 'light' ? 'primary.dark' : 'primary.light',
                '&:hover': {
                  backgroundColor: (theme) =>
                    theme.palette.mode === 'light'
                      ? 'rgba(25, 118, 210, 0.12)'
                      : 'rgba(144, 202, 249, 0.16)',
                },
                '& .MuiListItemIcon-root': {
                  color: (theme) =>
                    theme.palette.mode === 'light' ? 'primary.dark' : 'primary.light',
                },
              },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 0 }}>
              <ListItemIcon sx={{ minWidth: 36, mr: 1.5, justifyContent: 'center' }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.name}
                primaryTypographyProps={{
                  fontSize: isSubItem ? '0.8125rem' : '0.875rem',
                  fontWeight: selected ? 600 : 500,
                  noWrap: true,
                }}
              />
            </Box>
            {hasChildren && (expanded ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />)}
          </ListItemButton>
        </ListItem>

        {hasChildren && (
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            <List dense disablePadding>
              {item.children!.map((child) => renderMenuItem(child, true, level + 1))}
            </List>
          </Collapse>
        )}
      </React.Fragment>
    );
  };

  const drawerPaperSx = {
    width: DRAWER_WIDTH,
    boxSizing: 'border-box',
    borderRight: '1px solid',
    borderColor: 'divider',
    backgroundColor: 'background.paper',
    top: 'var(--template-frame-height, 72px)',
    height: 'calc(100% - var(--template-frame-height, 72px))',
  } as const;

  const drawerBody = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
      }}
    >
      <Box sx={{ flex: 1, overflow: 'auto' }}>
        <List dense disablePadding sx={{ py: 1 }}>
          {menuItems.map((item) => renderMenuItem(item, false, 0))}
        </List>
      </Box>

      {userProfile ? (
        <>
          <Divider />
          <Stack
            direction="row"
            sx={{
              p: 1.5,
              gap: 1,
              alignItems: 'center',
            }}
          >
            <Avatar
              alt={userProfile.name}
              src={userProfile.avatar}
              sx={{
                width: 36,
                height: 36,
                bgcolor: userProfile.avatar ? 'transparent' : 'primary.main',
                color: userProfile.avatar ? 'inherit' : 'primary.contrastText',
                fontSize: '0.875rem',
                fontWeight: 600,
              }}
            >
              {!userProfile.avatar &&
                userProfile.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2)}
            </Avatar>
            <Box sx={{ mr: 'auto', minWidth: 0, flex: 1 }}>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 500,
                  lineHeight: '16px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {userProfile.name}
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: 'text.secondary',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  display: 'block',
                }}
              >
                {userProfile.email}
              </Typography>
              {userProfile.role ? (
                <Typography
                  variant="caption"
                  sx={{ color: 'primary.main', fontSize: '0.7rem', fontWeight: 500 }}
                >
                  {userProfile.role.toUpperCase()}
                </Typography>
              ) : null}
            </Box>
            <OptionsMenu onLogout={onLogout} />
          </Stack>
        </>
      ) : null}
    </Box>
  );

  return (
    <>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => onMobileClose?.()}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': drawerPaperSx,
        }}
      >
        {drawerBody}
      </Drawer>

      <Drawer
        variant="permanent"
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          display: { xs: 'none', md: 'block' },
          '& .MuiDrawer-paper': drawerPaperSx,
        }}
      >
        {drawerBody}
      </Drawer>
    </>
  );
}
