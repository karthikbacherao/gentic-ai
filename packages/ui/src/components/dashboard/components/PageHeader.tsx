// @ts-nocheck
"use client";

import * as React from 'react';
import { Stack, Typography, Box } from '@mui/material';

export type PageHeaderProps = {
  title: string;
  subtitle?: string;
  actionButton?: React.ReactNode;
};

export default function PageHeader(props: PageHeaderProps) {
  const { title, subtitle, actionButton } = props;
  return (
    <Stack direction="row" alignItems={{ xs: 'flex-start', md: 'center' }} justifyContent="space-between" spacing={2} sx={{ mb: 2 }}>
      <Box>
        <Typography variant="h4" component="h1" gutterBottom>
          {title}
        </Typography>
        {subtitle ? (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        ) : null}
      </Box>
      {actionButton ? <Box>{actionButton}</Box> : null}
    </Stack>
  );
}


