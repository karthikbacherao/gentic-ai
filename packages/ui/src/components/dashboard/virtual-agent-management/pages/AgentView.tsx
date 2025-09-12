// @ts-nocheck
'use client';

import React from 'react';
import { Box, Typography, Paper } from '@mui/material';
import AgentAssistPanel from '../components/views/AgentAssistPanel';

export default function AgentView() {
  return (
    <Box sx={{ display: 'flex', height: '100vh', width: '100%' }}>
      {/* Main Workspace Area (simulating CRM/Softphone) */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <Paper
          elevation={1}
          sx={{
            p: 2,
            borderBottom: '1px solid',
            borderColor: 'divider',
            backgroundColor: 'background.paper',
          }}
        >
          <Typography variant="h6">Customer Service Workspace</Typography>
          <Typography variant="body2" color="text.secondary">
            Active Call: John Smith (Account #123456789) • Duration: 3:25
          </Typography>
        </Paper>

        {/* Main Content Area */}
        <Box sx={{ flex: 1, p: 3, backgroundColor: 'background.default' }}>
          <Paper
            elevation={0}
            sx={{
              height: '100%',
              p: 3,
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Typography variant="h5" sx={{ mb: 2, color: 'text.secondary' }}>
              CRM Interface
            </Typography>
            <Typography variant="body1" color="text.secondary" align="center">
              This area would contain the main CRM interface, customer information,<br />
              call controls, and other agent tools. The Agent Assist Panel is shown on the right.
            </Typography>
          </Paper>
        </Box>
      </Box>

      {/* Agent Assist Panel */}
      <AgentAssistPanel width={400} spacing="standard" />
    </Box>
  );
} 