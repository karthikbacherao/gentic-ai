import * as React from 'react';
import { Box, Typography, Stack, Chip, Button } from '@mui/material';
import Link from 'next/link';
import companyDashboardConfig from '@/cms/company-dashboard';

export default function CompanyDashboardWorkflowsPage() {
  const workflows = companyDashboardConfig.workflows;

  return (
    <Box sx={{ py: 2, display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Typography variant="h4" gutterBottom>
        Workflows
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 720, mb: 2 }}>
        Choose a workflow to run internal lead generation and email automation for Askable.
      </Typography>

      <Stack spacing={2}>
        {workflows.map((wf: any) => (
          <Box
            key={wf.id}
            sx={{
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'divider',
              p: 2,
              bgcolor: 'background.paper',
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
              <Box>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography variant="h6">{wf.title}</Typography>
                  <Chip label={wf.category} size="small" />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {wf.description}
                </Typography>
              </Box>
              <Button
                component={Link}
                href={`/internal/company-dashboard/workflows/${wf.slug}`}
                variant="outlined"
                size="small"
              >
                Open
              </Button>
            </Stack>
          </Box>
        ))}
      </Stack>
    </Box>
  );
}

