'use client';

import OperatorWorkflowInstancesPage from '@/components/operator/OperatorWorkflowInstancesPage';
import { genticWorkflowEscalationPage } from '@/cms/gentic-dashboard';

export default function OperatorWorkflowEscalationPage() {
  return (
    <OperatorWorkflowInstancesPage
      title={genticWorkflowEscalationPage.title}
      subtitle={genticWorkflowEscalationPage.subtitle}
      emptyState={genticWorkflowEscalationPage.emptyState}
      defaultStatus="AWAITING_HUMAN"
      transitionTypes={['HITL_REQUESTED', 'HITL_RESOLVED', 'AWAITING_HUMAN']}
    />
  );
}
