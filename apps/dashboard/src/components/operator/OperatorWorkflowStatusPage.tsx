'use client';

import OperatorWorkflowInstancesPage from '@/components/operator/OperatorWorkflowInstancesPage';
import { genticWorkflowStatusPage } from '@/cms/gentic-dashboard';

export default function OperatorWorkflowStatusPage() {
  return (
    <OperatorWorkflowInstancesPage
      title={genticWorkflowStatusPage.title}
      subtitle={genticWorkflowStatusPage.subtitle}
      emptyState={genticWorkflowStatusPage.emptyState}
    />
  );
}
