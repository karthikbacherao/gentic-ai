/** Shared session keys for operator pages (browser-only; never sent to third parties). */
export const DASHBOARD_SESSION_KEYS = {
  token: 'agent-mem:dashboard:token',
  tenantId: 'agent-mem:dashboard:tenantId',
  userId: 'agent-mem:dashboard:userId',
  spaceName: 'agent-mem:dashboard:spaceName',
  /** Last node UUID used in retrieval “get by id” inspector. */
  nodeLookupId: 'agent-mem:dashboard:nodeLookupId',
} as const;

export function readDashboardSession(key: string): string {
  if (typeof window === 'undefined') return '';
  return window.sessionStorage.getItem(key) ?? '';
}

export function writeDashboardSession(key: string, value: string): void {
  window.sessionStorage.setItem(key, value);
}
