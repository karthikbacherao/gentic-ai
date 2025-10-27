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
  Mic,
  MicOff,
} from '@mui/icons-material';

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
              Voice AI Demo
            </Typography>
            <IconButton onClick={onClose} sx={{ color: 'white' }}>
              <Close />
            </IconButton>
          </Box>

          {/* Main Content */}
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', px: 3, minHeight: 0, overflow: 'auto' }}>
            {/* Glowing Voice Orb */}
            <Box
              sx={{
                width: { xs: 200, sm: 250, md: 300 },
                height: { xs: 200, sm: 250, md: 300 },
                borderRadius: '50%',
                background: 'linear-gradient(45deg, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.1))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                mb: { xs: 3, sm: 4, md: 5 },
                animation: 'glow 2s ease-in-out infinite alternate',
                '@keyframes glow': {
                  '0%': {
                    boxShadow: '0 0 20px rgba(255, 255, 255, 0.5), 0 0 40px rgba(255, 255, 255, 0.3)',
                  },
                  '100%': {
                    boxShadow: '0 0 30px rgba(255, 255, 255, 0.8), 0 0 60px rgba(255, 255, 255, 0.5)',
                  },
                },
              }}
            >
              <Mic
                sx={{
                  fontSize: { xs: '3rem', sm: '4rem', md: '5rem' },
                  color: 'white',
                  opacity: 0.9,
                }}
              />
            </Box>

            {/* Instructions */}
            <Typography
              variant="h4"
              sx={{
                color: 'white',
                textAlign: 'center',
                mb: { xs: 2, sm: 3 },
                fontWeight: 600,
                fontSize: { xs: '1.2rem', sm: '1.5rem', md: '2rem' },
              }}
            >
              Click the microphone to start the demo
            </Typography>
            
            <Typography
              variant="h6"
              sx={{
                color: 'rgba(255, 255, 255, 0.8)',
                textAlign: 'center',
                mb: { xs: 3, sm: 4, md: 5 },
                maxWidth: 600,
                fontSize: { xs: '0.9rem', sm: '1rem', md: '1.2rem' },
              }}
            >
              Experience how Askable can understand your questions and provide intelligent, 
              conversational responses about your business.
            </Typography>

            {/* Demo Button */}
            <Box
              sx={{
                width: { xs: 80, sm: 100, md: 120 },
                height: { xs: 80, sm: 100, md: 120 },
                borderRadius: '50%',
                background: 'linear-gradient(45deg, #FF6B6B, #FF8E53)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 8px 32px rgba(255, 107, 107, 0.4)',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'scale(1.1)',
                  boxShadow: '0 12px 40px rgba(255, 107, 107, 0.6)',
                },
              }}
            >
              <MicOff sx={{ fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' }, color: 'white' }} />
            </Box>

            {/* Status Text */}
            <Typography
              variant="h6"
              sx={{
                color: 'rgba(255, 255, 255, 0.7)',
                textAlign: 'center',
                mt: { xs: 2, sm: 3 },
                fontSize: { xs: '0.8rem', sm: '1rem', md: '1.2rem' },
              }}
            >
              Demo voice assistant ready
            </Typography>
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
          height: '60vh',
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
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 3 }}>
          <Typography variant="h5" sx={{ color: 'white', fontWeight: 600 }}>
            Voice AI Demo
          </Typography>
          <IconButton onClick={onClose} sx={{ color: 'white' }}>
            <Close />
          </IconButton>
        </Box>

        {/* Main Content */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', px: 3 }}>
          {/* Glowing Voice Orb */}
          <Box
            sx={{
              width: 200,
              height: 200,
              borderRadius: '50%',
              background: 'linear-gradient(45deg, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.1))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              mb: 4,
              animation: 'glow 2s ease-in-out infinite alternate',
              '@keyframes glow': {
                '0%': {
                  boxShadow: '0 0 20px rgba(255, 255, 255, 0.5), 0 0 40px rgba(255, 255, 255, 0.3)',
                },
                '100%': {
                  boxShadow: '0 0 30px rgba(255, 255, 255, 0.8), 0 0 60px rgba(255, 255, 255, 0.5)',
                },
              },
            }}
          >
            <Mic
              sx={{
                fontSize: '4rem',
                color: 'white',
                opacity: 0.9,
              }}
            />
          </Box>

          {/* Instructions */}
          <Typography
            variant="h6"
            sx={{
              color: 'white',
              textAlign: 'center',
              mb: 2,
              fontWeight: 500,
            }}
          >
            Click the microphone to start the demo
          </Typography>
          
          <Typography
            variant="body1"
            sx={{
              color: 'rgba(255, 255, 255, 0.8)',
              textAlign: 'center',
              mb: 4,
              maxWidth: 400,
            }}
          >
            Experience how Askable can understand your questions and provide intelligent, 
            conversational responses about your business.
          </Typography>

          {/* Demo Button */}
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: 'linear-gradient(45deg, #FF6B6B, #FF8E53)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 8px 32px rgba(255, 107, 107, 0.4)',
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'scale(1.1)',
                boxShadow: '0 12px 40px rgba(255, 107, 107, 0.6)',
              },
            }}
          >
            <MicOff sx={{ fontSize: '2rem', color: 'white' }} />
          </Box>

          {/* Status Text */}
          <Typography
            variant="body2"
            sx={{
              color: 'rgba(255, 255, 255, 0.7)',
              textAlign: 'center',
              mt: 3,
            }}
          >
            Demo voice assistant ready
          </Typography>
        </Box>
      </Box>
    </Drawer>
  );
}