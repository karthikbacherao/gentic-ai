import React from 'react';
import { Box } from '@mui/material';
import customerServiceDemoConfig from '@/cms/customer-service-demo';
import { CustomerServiceDemoDashboard } from '@repo/ui/components/dashboard/customer-service/CustomerServiceDemoDashboard';
import { CustomerServiceDemoWidgetLoader } from '../CustomerServiceDemoWidgetLoader';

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

      <CustomerServiceDemoWidgetLoader
        apiBaseUrl="https://askable.gentic.in"
        siteId="happy-investor-cs"
      />
    </Box>
  );
}

