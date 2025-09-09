'use client';
import React, { useState } from 'react';
import { Box, Button, ButtonGroup, BoxProps } from '@mui/material';
import { usePathname } from 'next/navigation';
import { MenuButtonGroupCustomizations } from './customizations';

export interface MenuButtonItem {
  name: string;
  url: string;
  icon?: React.ComponentType<any>;
}

export interface MenuButtonGroupProps {
  /**
   * The variant of the menu button group component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The menu items to display
   */
  menu: MenuButtonItem[];
  /**
   * Whether to show on mobile only
   * @default true
   */
  mobileOnly?: boolean;
  /**
   * Whether to show on desktop only
   * @default false
   */
  desktopOnly?: boolean;
  /**
   * Whether to show scrollbar
   * @default false
   */
  showScrollbar?: boolean;
  /**
   * Callback when a button is clicked
   */
  onButtonClick?: (url: string) => void;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  mobileOnly: true,
  desktopOnly: false,
  showScrollbar: false,
};

export const MenuButtonGroup: React.FC<MenuButtonGroupProps> = (props) => {
  const {
    variant = defaultProps.variant,
    menu,
    mobileOnly = defaultProps.mobileOnly,
    desktopOnly = defaultProps.desktopOnly,
    showScrollbar = defaultProps.showScrollbar,
    onButtonClick,
    containerSx,
  } = props;

  const [selectedLink, setSelectedLink] = useState(menu[0]?.url || '');
  const pathname = usePathname();

  const customizations = MenuButtonGroupCustomizations[variant] || MenuButtonGroupCustomizations.common;

  const handleButtonClick = (url: string) => {
    setSelectedLink(url);
    onButtonClick?.(url);
  };

  const displayCondition = mobileOnly 
    ? { xs: 'block', sm: 'none' }
    : desktopOnly 
    ? { xs: 'none', sm: 'block' }
    : 'block';

  return (
    <Box 
      sx={{
        display: displayCondition,
        ...customizations.container,
        ...containerSx,
      }}
    >
      <Box
        sx={{
          ...customizations.scrollContainer,
          '&::-webkit-scrollbar': {
            display: showScrollbar ? 'block' : 'none',
          },
          msOverflowStyle: showScrollbar ? 'auto' : 'none',
          scrollbarWidth: showScrollbar ? 'auto' : 'none',
        }}
      >
        <ButtonGroup 
          variant="outlined" 
          aria-label="outlined button group"
          sx={customizations.buttonGroup}
        >
          {menu.map((item, index) => (
            <Button
              key={index}
              href={item.url}
              variant={pathname === item.url ? 'contained' : 'outlined'}
              onClick={() => handleButtonClick(item.url)}
              startIcon={item.icon ? <item.icon /> : undefined}
              sx={{
                ...customizations.button,
                ...(pathname === item.url && customizations.activeButton),
              }}
            >
              {item.name}
            </Button>
          ))}
        </ButtonGroup>
      </Box>
    </Box>
  );
};

MenuButtonGroup.defaultProps = defaultProps;

export default MenuButtonGroup; 