import React from 'react';
import { Box } from '@mui/material';
import Script from 'next/script';
import customerServiceDemoConfig from '@/cms/customer-service-demo';
import { CustomerServiceDemoDashboard } from '@repo/ui/components/dashboard/customer-service/CustomerServiceDemoDashboard';

const SCRIPT_NONCE = 'customer-service-demo-onboarding-agent';

export default function CustomerServiceOnboardingTabPage() {
  const onboardingAgentOverview = (
    customerServiceDemoConfig as {
      onboardingAgentOverview?: {
        widgetLabel?: string;
      };
    }
  ).onboardingAgentOverview;

  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        minHeight: '100vh',
        bgcolor: 'background.default',
      }}
    >
      <CustomerServiceDemoDashboard config={customerServiceDemoConfig} activeTabId="overview" />

      <Script
        nonce={SCRIPT_NONCE}
        src={`/versions/dev/askable-ws.js?nonce=${encodeURIComponent(SCRIPT_NONCE)}`}
        data-api-base-url="https://askable.gentic.in"
        data-site-id="askable-onboarding-agent"
        data-widget-type="ws"
        data-embed="false"
        data-embed-container="#onboarding-agent-embed-container"
        data-form-id="onboarding-agent-form"
        data-language="en"
        data-auto-open="false"
        data-auto-start="false"
        data-theme="light"
        data-size="medium"
        data-label={onboardingAgentOverview?.widgetLabel || 'Start voice onboarding'}
        strategy="afterInteractive"
      />
    </Box>
  );
}

