import React from 'react';
import { AppBar, Toolbar, Typography, Button, Box } from '@mui/material';

const TabBar = ({ title, buttons }) => {
  return (
    <AppBar position="sticky" variant="dense" sx={{ bgcolor: 'transparent' }} elevation={0}>
      <Toolbar variant="dense" >
        {/* Left side - Page Title */}
        <Typography variant="h4" sx={{ flexGrow: 1, color: '#0a0a0a' }}>
          {title}
        </Typography>

        {/* Right side - Buttons */}
        <Box>
          {buttons.map((button, index) => (
            <Button
              key={index}
              variant="outlined"
              color="primary"
              sx={{ marginLeft: 1,
            		borderRadius: '20px',
            		padding: '5px 15px',
            		color: 'text.primary',
            		border: '2px solid #c0c0c0',
								borderColor: button.borderColor,
            		backgroundColor: button.bgcolor,
            		textTransform: 'none',
            		marginLeft: 1,
            		'&:hover': {
            		  backgroundColor: '#f4f4f4',
            		},
          }}
              onClick={button.onClick}
							href={button.url}
            >
              {button.label}
            </Button>
          ))}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default TabBar;


