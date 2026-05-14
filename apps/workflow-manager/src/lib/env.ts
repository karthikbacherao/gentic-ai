import path from 'node:path';

/** Root-relative default: `content/workflows` under this app (committed samples + local edits). */
export function getWorkflowDefinitionsDir(): string {
  const override = process.env.WORKFLOW_MANAGER_DEFINITIONS_DIR;
  if (override && override.trim()) {
    return path.resolve(override.trim());
  }
  return path.join(process.cwd(), 'content', 'workflows');
}

/** If set, mutating API routes require `Authorization: Bearer <token>`. GET remains open unless `WORKFLOW_MANAGER_REQUIRE_AUTH_FOR_READ=1`. */
export function getWorkflowManagerApiToken(): string | undefined {
  const t = process.env.WORKFLOW_MANAGER_API_TOKEN;
  return t?.trim() || undefined;
}

export function requireAuthForRead(): boolean {
  return process.env.WORKFLOW_MANAGER_REQUIRE_AUTH_FOR_READ === '1';
}

/** If set, WM publishes orchestrator wake / completion envelopes to this Redis (stream `askable:wm:completion:v1`). */
export function getWorkflowManagerRedisUrl(): string | undefined {
  const u = process.env.WORKFLOW_MANAGER_REDIS_URL?.trim();
  return u && u.length > 0 ? u : undefined;
}
