import React from 'react';
import customerServiceDemoConfig from '@/cms/customer-service-demo';
import { CustomerServiceDemoDashboard } from '@repo/ui/components/dashboard/customer-service/CustomerServiceDemoDashboard';
import { WealthManagementDemoWidgetLoader } from './WealthManagementDemoWidgetLoader';

/** Onboarding tab + HNI onboarding agent widget (shared by `/wealth-management/[id]` and `.../onboarding`). */
export function WealthManagementOnboardingView({ demoId }: { demoId: string }) {
  const basePath = `/wealth-management/${demoId}`;

  const onboardingAgentOverview = (
    customerServiceDemoConfig as {
      onboardingAgentOverview?: {
        widgetLabel?: string;
      };
    }
  ).onboardingAgentOverview;

  return (
    <>
      <CustomerServiceDemoDashboard
        config={customerServiceDemoConfig}
        activeTabId="overview"
        basePath={basePath}
      />

      <WealthManagementDemoWidgetLoader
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
    </>
  );
}
