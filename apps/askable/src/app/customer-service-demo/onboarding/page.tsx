import React from 'react';
import { Box } from '@mui/material';
import customerServiceDemoConfig from '@/cms/customer-service-demo';
import { CustomerServiceDemoDashboard } from '@repo/ui/components/dashboard/customer-service/CustomerServiceDemoDashboard';
import { CustomerServiceDemoWidgetLoader } from '../CustomerServiceDemoWidgetLoader';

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

      <CustomerServiceDemoWidgetLoader
        apiBaseUrl="https://askable.gentic.in"
        siteId="askable-onboarding-agent"
        embed={false}
        embedContainer="#onboarding-agent-embed-container"
        formId="onboarding-agent-form"
        language="en"
        autoOpen={false}
        autoStart={false}
        theme="light"
        size="medium"
        label={onboardingAgentOverview?.widgetLabel || 'Start voice onboarding'}
      />
    </Box>
  );
}

