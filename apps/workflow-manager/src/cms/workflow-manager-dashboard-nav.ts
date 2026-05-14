/**
 * Dashboard navigation — Phase 1 operator surface for Workflow Manager.
 * @see Askable-Workflow-Manager-Design-Specification.md
 */
export const WORKFLOW_MANAGER_DASHBOARD_NAV_V1 = {
  title: 'Workflow Manager',
  items: [
    { label: 'Definitions', href: '/dashboard/workflows' },
    { label: 'Instances', href: '/dashboard/instances' },
    { label: 'Observability', href: '/dashboard/observability' },
  ],
} as const;
