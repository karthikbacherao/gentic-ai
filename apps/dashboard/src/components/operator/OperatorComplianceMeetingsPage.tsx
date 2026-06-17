'use client';

import Link from 'next/link';
import { Alert, Box, Button, Typography } from '@mui/material';
import { PageHeader } from '@repo/ui/dashboard';
import { genticComplianceMeetingsPage } from '@/cms/gentic-dashboard';

export default function OperatorComplianceMeetingsPage() {
  return (
    <Box>
      <PageHeader
        title={genticComplianceMeetingsPage.title}
        subtitle={genticComplianceMeetingsPage.subtitle}
        actionButton={
          <Button component={Link} href="/compliance" variant="outlined">
            Compliance hub
          </Button>
        }
      />
      <Alert severity="info">{genticComplianceMeetingsPage.deferredMessage}</Alert>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
        {genticComplianceMeetingsPage.deferredDetail}
      </Typography>
    </Box>
  );
}
