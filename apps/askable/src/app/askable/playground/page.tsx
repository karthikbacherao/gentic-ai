"use client";

import { Suspense } from 'react';
import { Box, Skeleton, Stack } from '@mui/material';
import { PageHeader } from '@repo/ui/dashboard';
import { DashboardPlayground } from '@/components/operator/DashboardPlayground';

function PlaygroundPageSkeleton() {
  return (
    <>
      <PageHeader
        title="Playground"
        subtitle="Test voice agents with live session controls before deploying to your site."
      />
      <Stack spacing={2} sx={{ maxWidth: 480, mb: 2 }}>
        <Skeleton variant="rounded" height={40} />
      </Stack>
      <Stack spacing={2}>
        <Skeleton variant="rounded" height={64} />
        <Skeleton variant="rounded" height={420} />
      </Stack>
    </>
  );
}

export default function PlaygroundPage() {
  return (
    <Suspense fallback={<PlaygroundPageSkeleton />}>
      <DashboardPlayground />
    </Suspense>
  );
}
