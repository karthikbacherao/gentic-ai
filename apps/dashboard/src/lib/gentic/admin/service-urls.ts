export function knowledgeSourceBaseUrl(): string {
  return (
    process.env.KNOWLEDGE_SOURCE_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_KNOWLEDGE_SOURCE_BASE_URL?.trim() ||
    'http://localhost:3050'
  ).replace(/\/+$/, '');
}

export function workflowManagerBaseUrl(): string | null {
  const url = process.env.WORKFLOW_MANAGER_BASE_URL?.trim();
  return url ? url.replace(/\/+$/, '') : null;
}

export function workflowManagerInstanceDashboardUrl(instanceId: string): string | null {
  const base = workflowManagerBaseUrl();
  if (!base || !instanceId.trim()) return null;
  return `${base}/dashboard/instances/${encodeURIComponent(instanceId.trim())}`;
}

export function workflowManagerAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token =
    process.env.WORKFLOW_MANAGER_API_TOKEN?.trim() ||
    process.env.AGENT_MEM_API_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}
