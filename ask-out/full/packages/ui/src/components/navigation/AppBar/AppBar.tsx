'use client';
import React, { useState } from 'react';
import { 
  Slide, 
  Menu, 
  MenuItem, 
  IconButton, 
  AppBar as MuiAppBar, 
  Typography, 
  Toolbar, 
  Button, 
  Box, 
  Container,
  AppBarProps as MuiAppBarProps
} from '@mui/material';
import Link from 'next/link';
import MenuIcon from '@mui/icons-material/Menu';
import useScrollTrigger from '@mui/material/useScrollTrigger';
// import { useSession } from 'next-auth/react';
import { AppBarCustomizations } from './customizations';

export interface AppBarProps extends Omit<MuiAppBarProps, 'variant'> {
  /**
   * The variant of the app bar
   * @default 'regular'
   */
  variant?: 'regular' | 'transparent' | 'elevated';
  /**
   * Whether to hide the app bar on scroll
   * @default false
   */
  hideOnScroll?: boolean;
  /**
   * Whether to show the dashboard button
   * @default false
   */
  showDashboardButton?: boolean;
  /**
   * Website name to display
   */
  websiteName?: string;
  /**
   * Logo sub text
   */
  logoSubText?: string;
  /**
   * Logo color
   */
  logoColor?: string;
  /**
   * Default logo color
   */
  defaultLogoColor?: string;
  /**
   * Navigation menu items
   */
  menuItems?: Array<{
    name: string;
    url: string | null;
    megaMenu?: any;
  }>;
  /**
   * Whether user is authenticated
   */
  isAuthenticated?: boolean;
  /**
   * Login URL
   * @default '/login'
   */
  loginUrl?: string;
  /**
   * Dashboard URL
   * @default '/dashboard'
   */
  dashboardUrl?: string;
  /**
   * Custom content to render in the app bar
   */
  children?: React.ReactNode;
}

const defaultProps = {
  variant: 'regular' as const,
  hideOnScroll: false,
  showDashboardButton: false,
  websiteName: 'Your Website',
  logoSubText: 'Powered by Gentic',
  logoColor: '#1976d2',
  defaultLogoColor: '#666666',
  loginUrl: '/login',
  dashboardUrl: '/dashboard',
};

function ElevationScroll({ children }: { children: React.ReactElement }) {
  const trigger = useScrollTrigger({
    disableHysteresis: true,
    threshold: 0,
  });

  return React.cloneElement(children, {
    sx: trigger ? 
      { boxShadow: 'none', margin: 0, zIndex: 99999, background: '#fff' } : 
      { boxShadow: 'none', margin: 0, zIndex: 99999, background: '#transparent' } 
  });
}

function HideOnScroll({ children, disableHideOnScroll }: { children: React.ReactElement; disableHideOnScroll?: boolean }) {
  const trigger = useScrollTrigger();

  return (
    <Slide appear={false} direction="down" in={disableHideOnScroll || !trigger}>
      {children}
    </Slide>
  );
}

export const AppBar: React.FC<AppBarProps> = (props) => {
  const {
    variant = defaultProps.variant,
    hideOnScroll = defaultProps.hideOnScroll,
    showDashboardButton = defaultProps.showDashboardButton,
    websiteName = defaultProps.websiteName,
    logoSubText = defaultProps.logoSubText,
    logoColor = defaultProps.logoColor,
    defaultLogoColor = defaultProps.defaultLogoColor,
    menuItems = [],
    isAuthenticated,
    loginUrl = defaultProps.loginUrl,
    dashboardUrl = defaultProps.dashboardUrl,
    children,
    sx,
    ...otherProps
  } = props;

  // const { data: session } = useSession();
  const authenticated = isAuthenticated ?? false;
  
  const [anchorElNav, setAnchorElNav] = useState<null | HTMLElement>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [showMegaMenu, setShowMegaMenu] = useState<any>(null);

  const customizations = AppBarCustomizations[variant] || AppBarCustomizations.common;

  const handleOpenNavMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorElNav(event.currentTarget);
  };

  const handleCloseNavMenu = () => {
    setAnchorElNav(null);
  };

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleMegaMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    const index = parseInt(event.currentTarget.getAttribute('data-index') || '0');
    setShowMegaMenu(menuItems[index]?.megaMenu);
    setAnchorEl(event.currentTarget);
  };

  const appBarContent = (
    <MuiAppBar 
      position="fixed" 
      sx={{
        background: customizations.background,
        boxShadow: customizations.boxShadow,
        zIndex: 999999,
        margin: 0,
        ...sx,
      }}
      {...otherProps}
    >
      <Toolbar>
        <Typography
          variant="h4"
          display="inline"
          sx={{
            textDecoration: 'none'
          }}
          component={Link}
          href="/"
        >
          <Typography
            display="inline"
            style={{
              background: logoColor,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
            variant="h4"
          >
            {websiteName}
          </Typography>
          <Typography 
            textAlign="right"
            display="inline"
            style={{
              background: defaultLogoColor,
              fontSize: '12px',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {` ${logoSubText}`}
          </Typography>
        </Typography>

        <Box sx={{ flexGrow: 1, ml: 8 }}>
          <Box sx={{ flexGrow: 1, display: { md: 'flex', xs: 'none' }, ml: 2 }}>
            {menuItems.map((item, index) => (
              <Link key={index} href={item.url || ""} passHref legacyBehavior>
                <Button
                  component="a"
                  data-index={index}
                  onClick={item.url === null ? handleMegaMenuClick : undefined}
                  sx={{
                    mr: 2,
                    px: 5,
                    textDecoration: 'none',
                    border: '2px solid #ddd',
                    borderRadius: 20,
                    color: '#0D0D0D',
                    display: 'block',
                    ...customizations.menuButton,
                  }}
                >
                  {item.name}
                </Button>
              </Link>
            ))}
          </Box>
        </Box>

        <Box sx={{ flexGrow: 0, display: { xs: 'flex', md: 'none' } }}>
          <IconButton
            size="large"
            aria-label="account of current user"
            aria-controls="menu-appbar"
            aria-haspopup="true"
            onClick={handleOpenNavMenu}
            color="primary"
          >
            <MenuIcon />
          </IconButton>
          <Menu
            id="menu-appbar"
            anchorEl={anchorElNav}
            anchorOrigin={{
              vertical: 'bottom',
              horizontal: 'left',
            }}
            keepMounted
            transformOrigin={{
              vertical: 'top',
              horizontal: 'left',
            }}
            open={Boolean(anchorElNav)}
            onClose={handleCloseNavMenu}
            sx={{ display: { xs: 'block', md: 'none' } }}
          >
            {menuItems.map((item, index) => (
              <MenuItem 
                key={index} 
                data-index={index} 
                fullWidth 
                component={Button} 
                href={item.url || ""} 
                onClick={item.url === null ? handleMegaMenuClick : undefined}
              >
                <Typography sx={{ textAlign: 'center' }}>{item.name}</Typography>
              </MenuItem>
            ))}
          </Menu>
        </Box>

        {authenticated ? (
          <>
            {showDashboardButton ? (
              <Button href={dashboardUrl} variant="outlined" component={Link}>
                Dashboard
              </Button>
            ) : (
              <Button variant="outlined">
                Logout
              </Button>
            )}
          </>
        ) : (
          <Button href={loginUrl} variant="outlined" component={Link}>
            Login
          </Button>
        )}

        {children}
      </Toolbar>
    </MuiAppBar>
  );

  return (
    <HideOnScroll disableHideOnScroll={!hideOnScroll}>
      <Box>
        <ElevationScroll>
          {appBarContent}
        </ElevationScroll>
      </Box>
    </HideOnScroll>
  );
};

AppBar.defaultProps = defaultProps;

export default AppBar; 