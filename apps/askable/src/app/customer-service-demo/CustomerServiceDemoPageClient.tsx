"use client";

import React from 'react';
import { Box } from '@mui/material';
import Script from 'next/script';
import { useSearchParams } from 'next/navigation';
import customerServiceDemoConfig from '@/cms/customer-service-demo';
import { CustomerServiceDemoDashboard } from '@repo/ui/dashboard/customer-service';

export default function CustomerServiceDemoPageClient() {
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
    <>
      <CustomerServiceDemoDashboard config={customerServiceDemoConfig} initialTabId={normalizedTab} />
      <Script
        src="/versions/dev/askable-ws.js"
        data-api-base-url="https://askable.gentic.in"
        data-site-id="happy-investor-cs"
        data-widget-type="ws"
        crossOrigin="anonymous"
        strategy="afterInteractive"
      />
    </>
  );
}

