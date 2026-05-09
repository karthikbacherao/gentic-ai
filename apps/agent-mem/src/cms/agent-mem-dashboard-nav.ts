export type AgentMemDashboardNavItem = {
  label: string;
  href: string;
};

/**
 * CMS-configurable operator dashboard navigation for `apps/agent-mem`.
 * Keep labels/routes here so operators can adjust IA without code changes in nav component logic.
 */
export const AGENT_MEM_DASHBOARD_NAV_V1 = {
  version: 1,
  title: 'AgentMem',
  items: [
    { label: 'Sweeps', href: '/dashboard/sweeps' },
    { label: 'Retrieval', href: '/dashboard/retrieval' },
    { label: 'Operations', href: '/dashboard/operations' },
  ],
} satisfies {
  version: number;
  title: string;
  items: AgentMemDashboardNavItem[];
};

