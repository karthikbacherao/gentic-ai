"use client";

import * as React from 'react';
import { Box, Typography, Button, Stack, Chip } from '@mui/material';
import Link from 'next/link';
import companyDashboardConfig from '@/cms/company-dashboard';

export default function CompanyDashboardHomePage() {
  const workflows = companyDashboardConfig.workflows;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <Typography variant="h4" gutterBottom>
          Internal Company Workflows
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Use these internal workflows to generate business leads, identify the right contacts,
          and trigger email outreach for Askable demos.
        </Typography>
      </Box>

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
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="flex-start"
              spacing={2}
            >
              <Box>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography variant="h6">{wf.title}</Typography>
                  <Chip label={wf.category} size="small" />
                </Stack>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 0.5, maxWidth: 720 }}
                >
                  {wf.description}
                </Typography>
              </Box>
              <Button
                component={Link}
                href={`/internal/company-dashboard/workflows/${wf.slug}`}
                variant="contained"
                size="small"
              >
                Open workflow
              </Button>
            </Stack>
          </Box>
        ))}
      </Stack>
    </Box>
  );
}


