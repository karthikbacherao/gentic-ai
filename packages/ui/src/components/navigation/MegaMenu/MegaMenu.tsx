'use client';
import React from 'react';
import { 
  Divider, 
  IconButton, 
  Button, 
  Box, 
  Typography, 
  Grid, 
  Card, 
  CardContent,
  BoxProps
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import Link from 'next/link';
import { MegaMenuCustomizations } from './customizations';

export interface MegaMenuItem {
  title: string;
  description?: string;
  url: string;
  target?: '_blank' | '_self' | '_parent' | '_top';
  bgcolor?: string;
  color?: string;
  icon?: React.ComponentType<any>;
}

export interface MegaMenuData {
  title: string;
  description: string;
  items: MegaMenuItem[];
}

export interface MegaMenuProps {
  /**
   * The variant of the mega menu component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The menu data to display
   */
  menu: MegaMenuData;
  /**
   * Callback when menu should close
   */
  onMenuClose: () => void;
  /**
   * Whether to show close button on mobile
   * @default true
   */
  showCloseButton?: boolean;
  /**
   * Whether to auto-close on mouse leave
   * @default true
   */
  autoClose?: boolean;
  /**
   * Whether to show dividers between items
   * @default true
   */
  showDividers?: boolean;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  showCloseButton: true,
  autoClose: true,
  showDividers: true,
};

const MegaMenuItem: React.FC<{
  item: MegaMenuItem;
  customizations: any;
}> = ({ item, customizations }) => {
  return (
    <Button
      component={Link}
      href={item.url}
      target={item.target}
      sx={{
        ...customizations.menuItem,
        background: item.bgcolor || customizations.menuItem.background,
        color: item.color || customizations.menuItem.color,
        borderColor: item.color || customizations.menuItem.borderColor,
      }}
    >
      {item.icon && <item.icon sx={{ mr: 1 }} />}
      {item.title}
    </Button>
  );
};

export const MegaMenu: React.FC<MegaMenuProps> = (props) => {
  const {
    variant = defaultProps.variant,
    menu,
    onMenuClose,
    showCloseButton = defaultProps.showCloseButton,
    autoClose = defaultProps.autoClose,
    showDividers = defaultProps.showDividers,
    containerSx,
  } = props;

  const customizations = MegaMenuCustomizations[variant] || MegaMenuCustomizations.common;

  const handleMouseLeave = () => {
    if (autoClose) {
      onMenuClose();
    }
  };

  return (
    <Box 
      onMouseLeave={handleMouseLeave}
      sx={{
        ...customizations.container,
        ...containerSx,
      }}
    >
      {showCloseButton && (
        <Box sx={customizations.closeButtonContainer}>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <IconButton 
              onClick={onMenuClose} 
              size="small"
              sx={customizations.closeButton}
            >
              <CloseIcon />
            </IconButton>
          </Box>
        </Box>
      )}
      
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2 }}>
        <Box sx={{ flex: { xs: 'none', md: '0 0 33%' } }}>
          <Box sx={customizations.headerContainer}>
            <Typography variant="h4" gutterBottom sx={customizations.title}>
              {menu.title}
            </Typography>
            <Typography variant="subtitle1" sx={customizations.description}>
              {menu.description}
            </Typography>
          </Box>
        </Box>
        
        {showDividers && (
          <Divider 
            orientation="vertical" 
            flexItem 
            sx={customizations.verticalDivider} 
          />
        )}
        
        <Box sx={{ flex: { xs: 'none', md: '1' } }}>
          <Box sx={customizations.itemsContainer}>
            {menu.items.map((item, index) => (
              <Box 
                key={index} 
                sx={{
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  ...customizations.itemWrapper,
                }}
              >
                <Box sx={{ flex: { xs: 'none', sm: '0 0 50%' }, textAlign: 'center' }}>
                  <MegaMenuItem 
                    item={item} 
                    customizations={customizations}
                  />
                </Box>
                <Box sx={{ flex: { xs: 'none', sm: '0 0 50%' } }}>
                  {item.description && (
                    <Typography variant="subtitle2" sx={customizations.itemDescription}>
                      {item.description}
                    </Typography>
                  )}
                  {showDividers && index < menu.items.length - 1 && (
                    <Divider sx={customizations.horizontalDivider} />
                  )}
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

MegaMenu.defaultProps = defaultProps;

export default MegaMenu; 