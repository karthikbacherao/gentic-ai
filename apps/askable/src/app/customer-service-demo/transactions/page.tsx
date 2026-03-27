import React from 'react';
import { Box } from '@mui/material';
import Script from 'next/script';
import customerServiceDemoConfig from '@/cms/customer-service-demo';
import { CustomerServiceDemoDashboard } from '@repo/ui/components/dashboard/customer-service/CustomerServiceDemoDashboard';

const SCRIPT_NONCE = 'customer-service-demo-happy-investor-cs';

export default function CustomerServiceTransactionsTabPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        minHeight: '100vh',
        bgcolor: 'background.default',
      }}
    >
      <CustomerServiceDemoDashboard config={customerServiceDemoConfig} activeTabId="transactions" />

      <Script
        nonce={SCRIPT_NONCE}
        src={`/versions/dev/askable-ws.js?nonce=${encodeURIComponent(SCRIPT_NONCE)}`}
        data-api-base-url="https://askable.gentic.in"
        data-site-id="happy-investor-cs"
        data-widget-type="ws"
        crossOrigin="anonymous"
        strategy="afterInteractive"
      />
    </Box>
  );
}

