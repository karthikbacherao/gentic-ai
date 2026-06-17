// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { genticSecurityPage } from '@/cms/gentic-dashboard';

export default function SecurityEncryptionClient() {
  return (
    <Box sx={{ width: '100%', maxWidth: '800px' }}>
      <Typography variant="h4" gutterBottom>
        Encryption
      </Typography>
      <Alert severity="info">{genticSecurityPage.encryptionNote}</Alert>
    </Box>
  );
}
