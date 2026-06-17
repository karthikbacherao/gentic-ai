'use client';

import { Box, Card, CardContent, Typography } from '@mui/material';
import { PageHeader } from '@repo/ui/dashboard';

type OperatorPlaceholderProps = {
  title: string;
  subtitle: string;
};

export default function OperatorPlaceholder({ title, subtitle }: OperatorPlaceholderProps) {
  return (
    <Box>
      <PageHeader title={title} subtitle={subtitle} />
      <Card variant="outlined" sx={{ maxWidth: 720 }}>
        <CardContent>
          <Typography variant="body2" color="text.secondary">
            This surface is on the operator route map and will be wired to Gentic admin APIs next.
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
