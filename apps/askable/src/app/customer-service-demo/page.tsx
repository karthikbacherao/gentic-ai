"use client";

import React from 'react';
import { Box } from '@mui/material';
import Script from 'next/script';
import { useSearchParams } from 'next/navigation';
import customerServiceDemoConfig from '@/cms/customer-service-demo';
import { CustomerServiceDemoDashboard } from '@repo/ui/src/components/dashboard/customer-service/CustomerServiceDemoDashboard';

export default function CustomerServiceDemoPage() {
  const searchParams = useSearchParams();
  const rawTab = (searchParams.get('tab') || '').toLowerCase();

  // Allow simple aliases like `transaction` → `transactions`
  const normalizedTab =
    rawTab === 'transaction'
      ? 'transactions'
      : rawTab === 'ticket'
        ? 'tickets'
        : rawTab || undefined;

  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        minHeight: '100vh',
        bgcolor: 'background.default',
      }}
    >
      <CustomerServiceDemoDashboard config={customerServiceDemoConfig} initialTabId={normalizedTab} />
      <Script
        src="/versions/dev/askable-ws.js"
        data-api-base-url="http://localhost:3000"
        data-site-id="happy-investor-cs"
        data-widget-type="ws"
        crossOrigin="anonymous"
        strategy="afterInteractive"
      />
    </Box>
  );
}


