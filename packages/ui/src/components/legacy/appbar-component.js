'use client';
import React, { useState } from 'react';
import { Slide, Menu, MenuItem, IconButton, AppBar, Typography, Toolbar, Button, Box, Container, Grid } from '@mui/material';
import LinkButton from '@repo/ui/components/LinkButton';
import LogoutButton from '@repo/ui/components/LogOutButton';
import MenuIcon from '@mui/icons-material/Menu';
import useScrollTrigger from '@mui/material/useScrollTrigger';
import Link from 'next/link';
import MegaMenu from '@repo/ui/components/mega-menu';
import menuConfig from 'settings/menu';
import CssBaseline from '@mui/material/CssBaseline';
import settings from 'settings/config';
import { useSession } from 'next-auth/react';

function ElevationScroll(props) {
  const { children } = props;

  const trigger = useScrollTrigger({
    disableHysteresis: true,
    threshold: 0,
  });

  return children
    ? React.cloneElement(children, {
        sx: trigger ? 
					{ boxShadow: 'none', margin: 0, zIndex: 99999, background: '#fff' } : 
					{ boxShadow: 'none', margin: 0, zIndex: 99999, background: '#transparent' } 
      })
    : null;
}

function HideOnScroll(props) {
  const { children, window, disableHideOnScroll } = props;
  // Note that you normally won't need to set the window ref as useScrollTrigger
  // will default to window.
  // This is only being set here because the demo is in an iframe.
  const trigger = useScrollTrigger({
    target: window ? window() : undefined,
  });

  return (
    <Slide appear={false} direction="down" in={ disableHideOnScroll || !trigger}>
      {children ?? <div />}
    </Slide>
  );
}

export default function AppBarComponent(props) {

	const { data: session } = useSession();
	const { 
		variant, isTransparent, settings, name, subText, logoColor, hideOnScroll = false, showDashboardButton=false
	} = props;

	const homeMenu = menuConfig.homeMenu;
 	const [anchorEl, setAnchorEl] = useState(null);
  const [showMegaMenu, setShowMegaMenu] = useState(null);
	const [anchorElNav, setAnchorElNav] = React.useState(null);

  const handleOpenNavMenu = (event) => {
    setAnchorElNav(event.currentTarget);
  };

  const handleCloseNavMenu = () => {
    setAnchorElNav(null);
  };

  const handleMenuClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleMegaMenuClick = (event) => {
		const index = event.currentTarget.dataset.index;
		setShowMegaMenu(homeMenu[index].megaMenu);
    setAnchorEl(event.currentTarget);
  };

	return (
	<HideOnScroll disableHideOnScroll={!hideOnScroll} {...props}>
	<Box>
	<AppBar position="fixed" sx={{ 
				background: isTransparent ? 'transparent' : '#fff', 
				boxShadow: 'none',
				zIndex: 999999,
				margin: 0
			}}>
			<Toolbar variant={variant}>
       	<Typography
          variant="h4"
					display="inline"
          sx={{
						textDecoration: 'none'
          }}
					component={Link}
					href={`/`}
        >
				<Typography
						display="inline"
            style={{
							background: logoColor ?? settings.theme.logoColor,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
						variant="h4"
          >
          {name ?? settings.websiteName}
					</Typography>
					<Typography textAlign="right"
						display="inline"
            style={{
							background: settings.theme.defaultLogoColor,
							fontSize: '12px',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
          {subText ? ` ${subText}` :  ` ${settings.logoSubText}`}
					</Typography>
        </Typography>
				<Box sx={{ flexGrow: 1, ml: 8  }}>
					<Box sx={{ flexGrow: 1, display: { md: 'flex', xs: 'none' }, ml: 2  }}>
					{
					homeMenu?.map((item, index) => (
						<Link href={item.url ?? ""} passHref prefetch 
									legacyBehavior
									sx={{ textDecoration: 'none' }}>
              <Button
								key={index}
								href={item.url ?? ""}
								component="a"
								data-index={index}
								onClick={item.url === null ? handleMegaMenuClick: null}
                sx={{ mr: 2, 
											px: 5,
											textDecoration: 'none',
											border: '2px solid #ddd', 
											borderRadius: 20, 
											color: '0D0D0D', 
											display: 'block' }}
              >
							{item.name}
              </Button>
						</Link>
						))
					}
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
							{homeMenu?.map((item, index) => (
                <MenuItem key={index} data-index={index} fullWidth component={Button} href={item.url ?? "" } onClick={item.url === null ? handleMegaMenuClick : null}>
                  <Typography key={index} sx={{ textAlign: 'center' }}>{item.name}</Typography>
                </MenuItem>
              ))}
            </Menu>
					{
						session ? (
							<>
							{	
								showDashboardButton ? 
									<LinkButton href={`/dashboard`} variant="outlined">
          	 			Dashboard	
          				</LinkButton>
									:
									<LogoutButton />
							}
							</>
						) : (
          		<LinkButton href={`/login`} variant="outlined">
          	  Login
          		</LinkButton>
					)
				}
				</Box>
				<Box sx={{ flexGrow: 0, display: { xs: 'none', md: 'flex' } }}>
					{
						session ? (
							<>
							{	
								showDashboardButton ? 
									<LinkButton href={`/dashboard`} variant="outlined">
          	 			Dashboard	
          				</LinkButton>
									:
									<LogoutButton />
							}
							</>
						) : (
          		<LinkButton href={`/login`} variant="outlined">
          	  Login
          	</LinkButton>
					)
				}
				</Box>
		 	</Toolbar>
		</AppBar>
		<Box>
			<Menu
			  anchorEl={anchorEl}
			  open={Boolean(anchorEl)}
				marginThreshold={0}
			  onClose={handleMenuClose}
				PaperProps={{
					style: {
						width: '100%',
						maxWidth: '100%',
						background: '#ddd',
						marginTop: 0,
						padding: 0,
						left: 0,
						right: 0,
					}
				}}
				anchorOrigin={{ vertical: 'bottom' }}
				transformOrigin={{ vertical: 'top' }}
			>
				<Box sx={{ m: 0 }}>
			    <MegaMenu handleMenuClose={handleMenuClose} menu={showMegaMenu} />
			  </Box>
			</Menu>
		 </Box>
		</Box>
		</HideOnScroll>
	);
}
