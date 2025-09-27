'use client';
import React, { useState } from 'react';
import { 
  Drawer, 
  List, 
  ListItemIcon, 
  ListItem, 
  ListItemText, 
  Typography, 
  Divider, 
  Toolbar, 
  Box,
  BoxProps,
  Button,
  ButtonGroup
} from '@mui/material';
import { usePathname } from 'next/navigation';
import { ResponsiveMenuCustomizations } from './customizations';

export interface MenuItem {
  name: string;
  url: string;
  section: string;
  icon?: React.ReactNode;
  subItem?: boolean;
}

export interface ResponsiveMenuProps {
  /**
   * The variant of the responsive menu
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The width of the drawer
   * @default 240
   */
  drawerWidth?: number;
  /**
   * The menu items to display
   */
  menuItems: MenuItem[];
  /**
   * Whether to show scrollable button group
   * @default false
   */
  showScrollableButtons?: boolean;
  /**
   * Whether to show section dividers
   * @default true
   */
  showDividers?: boolean;
  /**
   * Whether to show icons
   * @default true
   */
  showIcons?: boolean;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  drawerWidth: 240,
  showScrollableButtons: false,
  showDividers: true,
  showIcons: true,
};

const ScrollableButtonGroup: React.FC<{ menu: MenuItem[] }> = ({ menu }) => {
  const [selectedLink, setSelectedLink] = useState(menu[0]?.url || '');

  const handleButtonClick = (url: string) => {
    setSelectedLink(url);
  };

  return (
    <Box
      sx={{
        display: 'flex',
        overflowX: 'auto',
        whiteSpace: 'nowrap',
        padding: '10px',
        '&::-webkit-scrollbar': {
          display: 'none',
        },
        msOverflowStyle: 'none',
        scrollbarWidth: 'none',
      }}
    >
      <ButtonGroup variant="outlined" aria-label="outlined button group">
        {menu.map((item, index) => (
          <Button
            key={index}
            href={item.url}
            variant={selectedLink === item.url ? 'contained' : 'outlined'}
            onClick={() => handleButtonClick(item.url)}
            sx={{ marginRight: '8px' }}
          >
            {item.name}
          </Button>
        ))}
      </ButtonGroup>
    </Box>
  );
};

const groupByToMap = (items: MenuItem[], key: keyof MenuItem) => {
  return items.reduce((map, item) => {
    const groupKey = item[key] as string;
    if (!map.has(groupKey)) {
      map.set(groupKey, []);
    }
    map.get(groupKey)!.push(item);
    return map;
  }, new Map<string, MenuItem[]>());
};

export const ResponsiveMenu: React.FC<ResponsiveMenuProps> = (props) => {
  const {
    variant = defaultProps.variant,
    drawerWidth = defaultProps.drawerWidth,
    menuItems,
    showScrollableButtons = defaultProps.showScrollableButtons,
    showDividers = defaultProps.showDividers,
    showIcons = defaultProps.showIcons,
    containerSx,
  } = props;

  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const customizations = ResponsiveMenuCustomizations[variant] || ResponsiveMenuCustomizations.common;

  const handleDrawerClose = () => {
    setIsClosing(true);
    setMobileOpen(false);
  };

  const handleDrawerTransitionEnd = () => {
    setIsClosing(false);
  };

  const handleDrawerToggle = () => {
    if (!isClosing) {
      setMobileOpen(!mobileOpen);
    }
  };

  const menu = groupByToMap(menuItems, 'section');

  const menuList = (
    <List>
      {Array.from(menu.entries()).map(([section, items]) => (
        <div key={section}>
          <Typography 
            variant="subtitle1" 
            sx={customizations.sectionTitle}
          >
            {section}
          </Typography>
          {items.map((item, index) => (
            <div key={`${section}-${index}`}>
              <ListItem 
                href={item.url} 
                component="a"
                sx={{
                  ...customizations.listItem,
                  background: pathname === item.url ? customizations.activeItem.background : 'none',
                  p: item.subItem ? '1px' : '5px',
                  '&:hover': {
                    backgroundColor: customizations.listItem.hoverBackground,
                  },
                }}
              > 
                {showIcons && item.subItem !== true && (
                  <ListItemIcon sx={customizations.listItemIcon}>
                    {item.icon}
                  </ListItemIcon>
                )}
                <ListItemText
                  sx={customizations.listItemText}
                  primary={
                    <Typography 
                      variant={item.subItem ? "body2" : "body1"} 
                      sx={{
                        ...customizations.itemText,
                        ml: item.subItem ? '35px' : 0,
                      }}
                      fontWeight={item.subItem ? "500" : "bold"}
                    >
                      {item.name}
                    </Typography>
                  }
                />
              </ListItem>
            </div>
          ))}
          {showDividers && (
            <Divider sx={customizations.divider} />
          )}
        </div>
      ))}
    </List>
  );

  const drawer = (
    <div>
      <Box sx={{ overflow: 'auto' }}>
        <Toolbar />
        <Divider />
        {showScrollableButtons && menuItems.length > 0 && (
          <ScrollableButtonGroup menu={menuItems} />
        )}
        {menuList}
      </Box>
    </div>
  );

  return (
    <Box sx={containerSx}>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onTransitionEnd={handleDrawerTransitionEnd}
        onClose={handleDrawerClose}
        ModalProps={{
          keepMounted: true, // Better open performance on mobile.
        }}
        sx={{
          display: { xs: 'block', sm: 'none' },
          '& .MuiDrawer-paper': { 
            boxSizing: 'border-box',
            width: drawerWidth,
            ...customizations.drawer,
          },
        }}
      >
        {drawer}
      </Drawer>	
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', sm: 'block' },
          '& .MuiDrawer-paper': { 
            boxSizing: 'border-box',
            width: drawerWidth,
            ...customizations.drawer,
          },
        }}
        open
      >
        {drawer}
      </Drawer>
    </Box>	
  );
};

ResponsiveMenu.defaultProps = defaultProps;

export default ResponsiveMenu; 