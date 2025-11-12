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
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildEcommerceAgentContext, ecommerceDemoData } from './demoData';

interface EcommerceVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function EcommerceVoiceDemoDrawer({ open, onClose, fullScreen = false }: EcommerceVoiceDemoDrawerProps) {
  const { agent_persona } = ecommerceDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="Urban-Tek Voice Demo"
      agentProps={{
        buildContext: buildEcommerceAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find gear or answer questions.`,
      }}
    />
  );
}
