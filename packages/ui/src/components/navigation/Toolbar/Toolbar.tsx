'use client';
import React, { useState } from 'react';
import { 
  Toolbar as MuiToolbar, 
  Button, 
  ButtonGroup, 
  Menu, 
  MenuItem, 
  IconButton, 
  Box,
  BoxProps
} from '@mui/material';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import { ToolbarCustomizations } from './customizations';

export interface ToolbarMenuItem {
  label: string;
  icon: React.ComponentType<any>;
  action?: () => void;
  submenu?: ToolbarMenuItem[];
  disabled?: boolean;
}

export interface ToolbarButton {
  label: string;
  icon: React.ComponentType<any>;
  action?: () => void;
  menu?: ToolbarMenuItem[];
  disabled?: boolean;
  color?: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
}

export interface ToolbarProps {
  /**
   * The variant of the toolbar component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The toolbar buttons to display
   */
  buttons: ToolbarButton[];
  /**
   * The size of the buttons
   * @default 'medium'
   */
  size?: 'small' | 'medium' | 'large';
  /**
   * Whether to center the toolbar
   * @default true
   */
  centered?: boolean;
  /**
   * Whether to show scrollbar
   * @default false
   */
  showScrollbar?: boolean;
  /**
   * Whether to disable elevation
   * @default true
   */
  disableElevation?: boolean;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  size: 'medium' as const,
  centered: true,
  showScrollbar: false,
  disableElevation: true,
};

const SubMenuItem: React.FC<{
  item: ToolbarMenuItem;
  handleClose: () => void;
  customizations: any;
}> = ({ item, handleClose, customizations }) => {
  const [subAnchorEl, setSubAnchorEl] = useState<null | HTMLElement>(null);
  const subOpen = Boolean(subAnchorEl);

  const handleSubClick = (event: React.MouseEvent<HTMLElement>) => {
    if (item.submenu) {
      setSubAnchorEl(event.currentTarget);
    } else {
      item.action?.();
      handleClose();
    }
  };

  const handleSubClose = () => setSubAnchorEl(null);

  return (
    <>
      <MenuItem 
        onClick={handleSubClick}
        disabled={item.disabled}
        sx={customizations.subMenuItem}
      >
        <item.icon style={{ marginRight: 8 }} />
        {item.label}
        {item.submenu && <KeyboardArrowRightIcon style={{ marginLeft: 'auto' }} />}
      </MenuItem>
      {item.submenu && (
        <Menu 
          anchorEl={subAnchorEl}
          anchorOrigin={{
            vertical: 'top',
            horizontal: 'right',
          }}
          open={subOpen} 
          onClose={handleSubClose}
          sx={customizations.subMenu}
        >
          {item.submenu.map((sub, j) => (
            <MenuItem 
              key={j} 
              onClick={() => { 
                sub.action?.(); 
                handleClose(); 
              }}
              disabled={sub.disabled}
              sx={customizations.subMenuItem}
            >
              <sub.icon style={{ marginRight: 8 }} />
              {sub.label}
            </MenuItem>
          ))}
        </Menu>
      )}
    </>
  );
};

const ToolbarButton: React.FC<{
  btn: ToolbarButton;
  size: 'small' | 'medium' | 'large';
  variant: 'text' | 'outlined' | 'contained';
  customizations: any;
}> = ({ btn, size, variant, customizations }) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (btn.menu) {
      setAnchorEl(event.currentTarget);
    } else {
      btn.action?.();
    }
  };

  const handleClose = () => { 
    setAnchorEl(null); 
  };

  return (
    <>
      <Button 
        onClick={handleClick} 
        size={size} 
        variant={variant} 
        disabled={btn.disabled}
        color={btn.color}
        startIcon={
          <btn.icon sx={customizations.buttonIcon} />
        }
        endIcon={btn.menu ? <ArrowDropDownIcon /> : null}
        sx={customizations.button}
      >
        {btn.label}
      </Button>
      {btn.menu && (
        <Menu 
          anchorEl={anchorEl} 
          open={open} 
          onClose={handleClose}
          sx={customizations.menu}
        >
          {btn.menu.map((item, i) => (
            <SubMenuItem 
              key={i} 
              item={item} 
              handleClose={handleClose}
              customizations={customizations}
            />
          ))}
        </Menu>
      )}
    </>
  );
};

export const Toolbar: React.FC<ToolbarProps> = (props) => {
  const {
    variant = defaultProps.variant,
    buttons,
    size = defaultProps.size,
    centered = defaultProps.centered,
    showScrollbar = defaultProps.showScrollbar,
    disableElevation = defaultProps.disableElevation,
    containerSx,
  } = props;

  const customizations = ToolbarCustomizations[variant] || ToolbarCustomizations.common;

  return (
    <Box 
      sx={{ 
        mb: 1, 
        marginTop: '5px',
        justifyContent: centered ? 'center' : 'flex-start',
        display: 'flex',
        alignItems: 'center',
        ...containerSx,
      }}
    >
      <Box
        sx={{
          ...customizations.toolbarContainer,
          display: 'flex',
          overflowX: 'auto',
          whiteSpace: 'nowrap',
          padding: '0px',
          '&::-webkit-scrollbar': {
            display: showScrollbar ? 'block' : 'none',
          },
          msOverflowStyle: showScrollbar ? 'auto' : 'none',
          scrollbarWidth: showScrollbar ? 'auto' : 'none',
        }}
      >
        <ButtonGroup 
          disableElevation={disableElevation} 
          variant="contained" 
          size={size} 
          color="primary"
          sx={customizations.buttonGroup}
        >
          {buttons.map((btn, index) => (
            <ToolbarButton 
              key={index} 
              btn={btn} 
              variant="contained" 
              size={size}
              customizations={customizations}
            />
          ))}
        </ButtonGroup>
      </Box>
    </Box>
  );
};

Toolbar.defaultProps = defaultProps;

export default Toolbar; 