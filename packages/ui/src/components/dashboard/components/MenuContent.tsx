// @ts-nocheck
"use client";

import * as React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Collapse from '@mui/material/Collapse';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';

export interface MenuItem {
  name: string;
  url: string;
  icon: React.ReactNode;
  section: string;
  subItem?: boolean;
  children?: MenuItem[];
}

export interface MenuContentProps {
  menuItems?: MenuItem[];
  defaultMenuItems?: MenuItem[];
}

const defaultMenuItems: MenuItem[] = [
  { 
    name: 'Dashboard', 
    url: '/dashboard', 
    icon: <HomeRoundedIcon />, 
    section: 'Home' 
  },
  { 
    name: 'Analytics', 
    url: '/dashboard/analytics', 
    icon: <AnalyticsRoundedIcon />, 
    section: 'Home' 
  },
  { 
    name: 'Clients', 
    url: '/dashboard/clients', 
    icon: <PeopleRoundedIcon />, 
    section: 'Home' 
  },
  { 
    name: 'Tasks', 
    url: '/dashboard/tasks', 
    icon: <AssignmentRoundedIcon />, 
    section: 'Home' 
  },
  { 
    name: 'Settings', 
    url: '/dashboard/settings', 
    icon: <SettingsRoundedIcon />, 
    section: 'Settings' 
  },
  { 
    name: 'About', 
    url: '/dashboard/about', 
    icon: <InfoRoundedIcon />, 
    section: 'Settings' 
  },
  { 
    name: 'Feedback', 
    url: '/dashboard/feedback', 
    icon: <HelpRoundedIcon />, 
    section: 'Settings' 
  },
];

// Import icons
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import AnalyticsRoundedIcon from '@mui/icons-material/AnalyticsRounded';
import PeopleRoundedIcon from '@mui/icons-material/PeopleRounded';
import AssignmentRoundedIcon from '@mui/icons-material/AssignmentRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import InfoRoundedIcon from '@mui/icons-material/InfoRounded';
import HelpRoundedIcon from '@mui/icons-material/HelpRounded';

export default function MenuContent({ menuItems = [], defaultMenuItems: customDefaultItems }: MenuContentProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [expandedMap, setExpandedMap] = React.useState<Record<string, boolean>>({});

  // Use provided menu items or fall back to defaults
  const items = menuItems.length > 0 ? menuItems : (customDefaultItems || []);

  // Auto-expand parent sections when child routes are active
  React.useEffect(() => {
    const newExpandedMap: Record<string, boolean> = {};
    
    items.forEach(item => {
      if (item.children && item.children.length > 0) {
        // Check if any child route matches the current pathname
        const hasActiveChild = item.children.some(child => 
          pathname === child.url || pathname.startsWith(child.url + '/')
        );
        
        if (hasActiveChild) {
          newExpandedMap[item.url] = true;
        }
      }
    });
    
    setExpandedMap(prev => ({ ...prev, ...newExpandedMap }));
  }, [pathname, items]);

  const handleItemClick = (url: string) => {
    router.push(url);
  };

  const handleSectionToggle = (section: string) => {
    setExpandedMap(prev => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const isItemSelected = (url: string) => {
    // Exact match
    if (pathname === url) return true;
    
    // For parent routes, only match if there's no more specific child route
    // This prevents parent routes from being highlighted when on child routes
    if (pathname.startsWith(url + '/')) {
      // Check if this is a parent route and if there's a more specific child route
      const remainingPath = pathname.slice(url.length + 1); // Remove the parent path + '/'
      const hasMoreSpecificRoute = items.some(item => 
        item.url !== url && 
        item.url.startsWith(url + '/') && 
        pathname.startsWith(item.url)
      );
      
      // Only highlight parent if there's no more specific child route
      return !hasMoreSpecificRoute;
    }
    
    return false;
  };

  const renderMenuItem = (item: MenuItem, isSubItem = false, level = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const expanded = expandedMap[item.url] || false;
    return (
      <React.Fragment key={item.name}>
        <ListItem 
          disablePadding 
          sx={{ 
            display: 'block',
            pl: level * 2,
          }}
        >
          <ListItemButton 
            selected={isItemSelected(item.url)}
            onClick={() => {
              if (hasChildren) {
                setExpandedMap(prev => ({ ...prev, [item.url]: !expanded }));
              } else {
                router.push(item.url);
              }
            }}
            sx={{
              minHeight: 48,
              justifyContent: hasChildren ? 'space-between' : 'flex-start',
              px: 2.5,
              '&.Mui-selected': {
                backgroundColor: (theme) => theme.palette.mode === 'light' 
                  ? 'rgba(25, 118, 210, 0.08)' 
                  : 'rgba(144, 202, 249, 0.12)',
                color: (theme) => theme.palette.mode === 'light' 
                  ? 'primary.dark' 
                  : 'primary.light',
                '&:hover': {
                  backgroundColor: (theme) => theme.palette.mode === 'light' 
                    ? 'rgba(25, 118, 210, 0.12)' 
                    : 'rgba(144, 202, 249, 0.16)',
                },
                '& .MuiListItemIcon-root': {
                  color: (theme) => theme.palette.mode === 'light' 
                    ? 'primary.dark' 
                    : 'primary.light',
                },
              },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', flex: 1 }}>
              <ListItemIcon sx={{ minWidth: 0, mr: 2, justifyContent: 'center' }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText 
                primary={item.name} 
                primaryTypographyProps={{
                  fontSize: isSubItem ? '0.875rem' : '1rem',
                  fontWeight: isItemSelected(item.url) ? 600 : 400,
                }}
              />
            </Box>
            {hasChildren && (expanded ? <ExpandLess /> : <ExpandMore />)}
          </ListItemButton>
        </ListItem>
        
        {hasChildren && (
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            <List dense>
              {item.children!.map(child => renderMenuItem(child, true, level + 1))}
            </List>
          </Collapse>
        )}
      </React.Fragment>
    );
  };

  return (
    <Stack sx={{ flexGrow: 1, p: 1, justifyContent: 'space-between' }}>
      <List dense>
        {items.map(item => renderMenuItem(item, false, 0))}
      </List>
    </Stack>
  );
}
