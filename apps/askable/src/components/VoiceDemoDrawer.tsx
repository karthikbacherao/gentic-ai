'use client';

import React, { useEffect } from 'react';
import {
  Dialog,
  Drawer,
  Box,
  Typography,
  IconButton,
  useTheme,
  useMediaQuery,
  Slide,
} from '@mui/material';
import {
  Close,
} from '@mui/icons-material';
import { AskableVoiceDemoAgent } from './DemoAgent';

interface VoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function VoiceDemoDrawer({ open, onClose, fullScreen = false }: VoiceDemoDrawerProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  useEffect(() => {
    if (!open) {
      // Reset any potential state issues when closing
      document.body.style.overflow = '';
    }
  }, [open]);

  // Use conditional rendering instead of conditional return to ensure proper cleanup
  if (fullScreen) {
    return (
      <Dialog
        key={`fullscreen-${open}`}
        fullScreen
        open={open}
        onClose={onClose}
        TransitionComponent={(props) => <Slide {...props} direction="up" />}
        disableEscapeKeyDown={false}
        keepMounted={false}
        PaperProps={{
          sx: {
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 70%)',
              pointerEvents: 'none',
            },
          },
        }}
      >
        <Box sx={{ position: 'relative', zIndex: 1, height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Header */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2, flexShrink: 0 }}>
            <Typography variant="h5" sx={{ color: 'white', fontWeight: 600 }}>
              Askable Voice Demo
            </Typography>
            <IconButton onClick={onClose} sx={{ color: 'white' }}>
              <Close />
            </IconButton>
          </Box>

          {/* Demo Agent Content */}
          <Box sx={{ flex: 1, overflow: 'auto', background: 'rgba(255, 255, 255, 0.95)', borderRadius: '20px 20px 0 0', mt: 2 }}>
            <AskableVoiceDemoAgent />
          </Box>
        </Box>
      </Dialog>
    );
  }

  return (
    <Drawer
      key={`bottom-${open}`}
      anchor="bottom"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          height: '80vh',
          borderRadius: '20px 20px 0 0',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 70%)',
            pointerEvents: 'none',
          },
        },
      }}
    >
      <Box sx={{ position: 'relative', zIndex: 1, height: '100%', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 3, flexShrink: 0 }}>
          <Typography variant="h5" sx={{ color: 'white', fontWeight: 600 }}>
            Askable Voice Demo
          </Typography>
          <IconButton onClick={onClose} sx={{ color: 'white' }}>
            <Close />
          </IconButton>
        </Box>

        {/* Demo Agent Content */}
        <Box sx={{ flex: 1, overflow: 'auto', background: 'rgba(255, 255, 255, 0.95)', borderRadius: '20px 20px 0 0', mt: 2 }}>
          <AskableVoiceDemoAgent />
        </Box>
      </Box>
    </Drawer>
  );
}