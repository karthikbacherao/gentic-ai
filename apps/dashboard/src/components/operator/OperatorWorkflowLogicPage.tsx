'use client';

import OperatorWorkflowInstancesPage from '@/components/operator/OperatorWorkflowInstancesPage';
import { genticWorkflowLogicPage } from '@/cms/gentic-dashboard';

export default function OperatorWorkflowLogicPage() {
  return (
    <OperatorWorkflowInstancesPage
      title={genticWorkflowLogicPage.title}
      subtitle={genticWorkflowLogicPage.subtitle}
      emptyState={genticWorkflowLogicPage.emptyState}
    />
  );
}
