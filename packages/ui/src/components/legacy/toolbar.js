'use client';
import React, { useState } from 'react';
import { Toolbar, Button, ButtonGroup, Menu, MenuItem, IconButton, Box } from '@mui/material';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import settings from 'settings/config';

export default function ToolbarMenu({ buttons, size = 'medium' }) {
  return (
		<Box sx={{ mb: 1, marginTop: '5px' }} justifyContent="center" display='flex' alignItems="center">
    <Box
      sx={{
        display: 'flex',
        overflowX: 'auto',
        whiteSpace: 'nowrap',
        padding: '0px',
        '&::-webkit-scrollbar': {
          display: 'none',
        },
        msOverflowStyle: 'none',
        scrollbarWidth: 'none',
      }}
    >
      <ButtonGroup disableElevation variant="contained" size={size} color="toolbar"
				sx={{ 
					border: `2px solid ${settings.theme.primaryButtonBorderColor}`
				}}>
        {buttons.map((btn, index) => (
          <ToolbarButton key={index} btn={btn} variant="contained" size={size} />
        ))}
      </ButtonGroup>
		</Box>
    </Box>
  );
}

function SubMenuItem({ item, handleClose }) {
  const [subAnchorEl, setSubAnchorEl] = useState(null);
  const subOpen = Boolean(subAnchorEl);

  const handleSubClick = (event) => {
    if (item.submenu) {
      setSubAnchorEl(event.currentTarget);
    } else {
      item.action && item.action();
      handleClose();
    }
  };

  const handleSubClose = () => setSubAnchorEl(null);

  return (
    <>
      <MenuItem onClick={handleSubClick}>
        <item.icon style={{ marginRight: 8 }} />
        {item.label}
        {item.submenu && <KeyboardArrowRightIcon style={{ marginLeft: 'auto' }} />}
      </MenuItem>
      {item.submenu && (
        <Menu anchorEl={subAnchorEl}
						anchorOrigin={{
							vertical: 'top',
							horizontal: 'right',
						}}
						open={subOpen} onClose={handleSubClose}>
          {item.submenu.map((sub, j) => (
            <MenuItem key={j} onClick={() => { sub.action(); handleClose(); } }>
              <sub.icon style={{ marginRight: 8 }} />
              {sub.label}
            </MenuItem>
          ))}
        </Menu>
      )}
    </>
  );
}

function ToolbarButton({ btn, size, variant }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  const handleClick = (event) => {
    if (btn.menu) {
      setAnchorEl(event.currentTarget);
    } else {
      btn.action && btn.action();
    }
  };

  const handleClose = () => { setAnchorEl(null); }

  return (
		<>	
      <Button onClick={handleClick} size={size} variant={variant} startIcon={<btn.icon 
			 sx={{
				bgcolor: settings.theme.primaryButtonColor, 
				border: `2px solid ${settings.theme.primaryButtonBorderColor}`,
				color: settings.theme.primaryButtonTextColor,
			 }} />}
        endIcon={btn.menu ? <ArrowDropDownIcon /> : null}>
        {btn.label}
      </Button>
      {btn.menu && (
        <Menu anchorEl={anchorEl} open={open} onClose={handleClose}>
          {btn.menu.map((item, i) => (
						<SubMenuItem key={i} item={item} handleClose={handleClose} />
          ))}
        </Menu>
      )}
    </>
  );
}
