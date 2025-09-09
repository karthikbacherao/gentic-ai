import React from 'react';
import { Box, Container } from '@mui/material';
import AppHeader from '@repo/ui/components/appbar';
import ResponsiveMenu from '@repo/ui/components/ResponsiveMenu';
import MenuButtonGroup from '@repo/ui/components/MenuButtonGroup';
import Footer from '@repo/ui/components/footer';
import menuConfig from 'settings/menu';

export default function DashboardLayout({ children }) {

	const menuItems = menuConfig.items;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
			<AppHeader />
      <Box sx={{ display: 'flex', flexGrow: 1, pt: 0 }}>
      	<ResponsiveMenu drawerWidth={200} />
        <Container sx={{ flexGrow: 1, p: 2, mt: 0, ml: { xs: 0, sm: '200px'}, bgcolor:'#E3F2FD' }}>
					<MenuButtonGroup menu={menuItems} 
						sx={{ display: {xs: 'block', md: 'none'} }} />
          {children}
        </Container>
      </Box>
      <Footer />
    </Box>
  );
};
