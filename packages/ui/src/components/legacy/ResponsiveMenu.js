'use client';
import React, { useState } from 'react';
import { Drawer, List, ListItemIcon, ListItem, ListItemText, useMediaQuery, useTheme } from '@mui/material';
import { Typography, Divider, Toolbar, Box } from '@mui/material';
import { Button, ButtonGroup } from '@mui/material';
import { usePathname } from 'next/navigation'
import menuConfig from 'settings/menu';
import { groupByToMap } from '@repo/lib/utils/common';
import LinkButton from '@repo/ui/components/LinkButton';

const ScrollableButtonGroup = ({ menu }) => {
  const [selectedLink, setSelectedLink] = useState(menu[0].url);

  const handleButtonClick = (url) => {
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

const ResponsiveMenu = ({ drawerWidth, variant }) => {

	const pathname = usePathname();
	const [mobileOpen, setMobileOpen] = React.useState(false);
  const [isClosing, setIsClosing] = React.useState(false);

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

	const menuItems = menuConfig.items;
	const menu = groupByToMap(menuItems, 'section');
	const menuList = (
	  <List>
	    {Array.from(menu.entries()).map(([section, items]) => (
	      <div key={section}>
	        <Typography variant="subtitle1" 
							sx={{ color: '#aaa', m: 1, ml: '16px', mb: 0, fontWeight: 'bold' }}>
	          {section}
	        </Typography>
	        {items.map((item, index) => (
	          <div key={`${section}-${index}`}>
	            <ListItem href={item.url} component="a"
								sx={{
									ml: '10px',
									background: pathname === item.url ? "#eee" : 'none',
									p: item.subItem ? '1px': '5px',
									'&:hover': {
										backgroundColor: '#eee'
									}
								}}> 
	              { 
									item.subItem !== true && 
									<ListItemIcon sx={{ minWidth: 32 }}>
	                {item.icon}
	              	</ListItemIcon>
								}
	              <ListItemText
	                sx={{ color: '#6b6771' }}
	                primary={
	                  <Typography variant={ item.subItem ? "body2": "body1"} 
												sx={{ ml: item.subItem ? '35px' : 0 }}
												fontWeight={ item.subItem ? "500": "bold" }>
	                    {item.name}
	                  </Typography>
	                }
	              />
	            </ListItem>
	          </div>
	        ))}
	            <Divider sx={{ fontWeight: 'bolder', borderBottomWidth: '2px' }} />
	      </div>
	    ))}
	  </List>
	);
	/*
	const menuList = (
    <List>
			{menu.forEach((items, section) => { console.log(items); return (
				<div key={section}>
				<Typography variant="h6">
				{section.name}
				</Typography>
				{
      	items.forEach((item, index) => { console.log(item); return (
					<div key={`${section}-${index}`}>
      	  	<ListItem href={item.url} component="a" key={item.name}>
						 <ListItemIcon sx={{ minWidth: 32 }}>
							{ item.icon }
      	     </ListItemIcon>
						<ListItemText 
							sx={{ color: '#6b6771' }}
							primary={<Typography variant="body1" fontWeight="bold">
													{item.name}
											 </Typography>}/>
							</ListItem>
      	      {<Divider sx={{ fontWeight: 'bolder', borderBottomWidth: '2px' }} />}
					</div>
      	)})}
				</div>
			)})}
    </List>
  );
	*/

	const drawer = (
    <div>
      <Box sx={{ overflow: 'auto' }}>
      <Toolbar variant={ variant ?? "regular" } />
      <Divider />
       	{menuList}
			</Box>
		</div>
	);

  return (
    <div>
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
            '& .MuiDrawer-paper': { boxSizing: 'border-box',
																		width: drawerWidth },
          }}
        >
          {drawer}
     	</Drawer>	
      <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box',
																		width: drawerWidth },
          }}
          open
        >
          {drawer}
        </Drawer>
		 	</div>	
  );
};

export default ResponsiveMenu;
