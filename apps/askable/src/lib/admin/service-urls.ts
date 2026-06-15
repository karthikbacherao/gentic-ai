/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/admin/service-urls
 *
 * Wave 2: {@link workflowManagerInstanceDashboardUrl} deep-links manual runs to WM UI.
 */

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

/** Deep-link to Workflow Manager instance timeline (P1X-4e, Wave 2). */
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
