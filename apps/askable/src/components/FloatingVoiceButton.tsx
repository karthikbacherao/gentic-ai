'use client';

import React, { useState } from 'react';
import {
  Fab,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Box,
} from '@mui/material';
import {
  Mic,
  Fullscreen,
  FullscreenExit,
} from '@mui/icons-material';
import { trackDemoButtonClick } from '@/lib/utils/analytics';

interface FloatingVoiceButtonProps {
  onOpenDemo: (fullScreen: boolean) => void;
}

export default function FloatingVoiceButton({ onOpenDemo }: FloatingVoiceButtonProps) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleBottomHalf = () => {
    trackDemoButtonClick('half');
    onOpenDemo(false);
    handleClose();
  };

  const handleFullScreen = () => {
    trackDemoButtonClick('full');
    onOpenDemo(true);
    handleClose();
  };

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 1000,
      }}
    >
      <Fab
        color="primary"
        aria-label="voice demo"
        onClick={handleClick}
        sx={{
          background: 'linear-gradient(45deg, #FF6B35, #FF8C42)',
          width: 64,
          height: 64,
          boxShadow: '0 8px 32px rgba(255, 107, 53, 0.3)',
          '&:hover': {
            background: 'linear-gradient(45deg, #FF8C42, #FF6B35)',
            transform: 'scale(1.1)',
            boxShadow: '0 12px 40px rgba(255, 107, 53, 0.4)',
          },
          transition: 'all 0.3s ease',
        }}
      >
        <Mic sx={{ fontSize: '1.8rem', color: 'white' }} />
      </Fab>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        PaperProps={{
          sx: {
            borderRadius: 2,
            mt: 1,
            minWidth: 200,
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
          },
        }}
      >
        <MenuItem onClick={handleBottomHalf}>
          <ListItemIcon>
            <FullscreenExit sx={{ color: '#FF6B35' }} />
          </ListItemIcon>
          <ListItemText 
            primary="Half Screen" 
            secondary="Slide up from bottom"
          />
        </MenuItem>
        <MenuItem onClick={handleFullScreen}>
          <ListItemIcon>
            <Fullscreen sx={{ color: '#FF6B35' }} />
          </ListItemIcon>
          <ListItemText 
            primary="Full Screen" 
            secondary="Immersive experience"
          />
        </MenuItem>
      </Menu>
    </Box>
  );
}
