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
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import { usePathname, useRouter } from 'next/navigation';

interface MenuItemType {
  name: string;
  url: string;
  icon: any;
  section: string;
  children?: MenuItemType[];
  subItem?: boolean;
}

interface SideMenuProps {
  menuItems: MenuItemType[];
}

export default function SideMenu({ menuItems }: SideMenuProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [expandedMap, setExpandedMap] = React.useState<Record<string, boolean>>({});

  // Auto-expand parent sections when child routes are active
  React.useEffect(() => {
    const newExpandedMap: Record<string, boolean> = {};
    
    menuItems.forEach(item => {
      if (item.children && item.children.length > 0) {
        // Check if any child route matches the current pathname
        const hasActiveChild = item.children.some(child => 
          pathname === child.url || pathname.startsWith(child.url + '/')
        );
        
        if (hasActiveChild) {
          newExpandedMap[item.name] = true;
        }
      }
    });
    
    setExpandedMap(prev => ({ ...prev, ...newExpandedMap }));
  }, [pathname, menuItems]);

  const handleItemClick = (item: MenuItemType) => {
    if (item.children && item.children.length > 0) {
      // Toggle submenu
      setExpandedMap(prev => ({
        ...prev,
        [item.name]: !prev[item.name],
      }));
    } else {
      // Navigate to page
      router.push(item.url);
    }
  };

  const isItemSelected = (url: string) => {
    // Exact match
    if (pathname === url) return true;
    
    // For parent routes, only match if there's no more specific child route
    // This prevents parent routes from being highlighted when on child routes
    if (pathname.startsWith(url + '/')) {
      // Check if this is a parent route and if there's a more specific child route
      const remainingPath = pathname.slice(url.length + 1); // Remove the parent path + '/'
      const hasMoreSpecificRoute = menuItems.some(item => 
        item.url !== url && 
        item.url.startsWith(url + '/') && 
        pathname.startsWith(item.url)
      );
      
      // Only highlight parent if there's no more specific child route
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
            pl: level * 2,
          }}
        >
          <ListItemButton 
            selected={selected}
            onClick={() => handleItemClick(item)}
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
                  fontWeight: selected ? 600 : 400,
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
    <Drawer
      variant="permanent"
      sx={{
        width: 280,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: 280,
          boxSizing: 'border-box',
          borderRight: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'background.paper',
        },
      }}
    >
      <Box sx={{ overflow: 'auto', mt: '64px' }}>
        <List dense>
          {menuItems.map(item => renderMenuItem(item, false, 0))}
        </List>
      </Box>
    </Drawer>
  );
}
