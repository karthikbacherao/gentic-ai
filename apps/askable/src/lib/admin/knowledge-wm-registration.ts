import { knowledgeSourceBaseUrl } from '@/lib/admin/service-urls';

export type WmDefinitionRegistrationResult = {
  attempted: boolean;
  configured: boolean;
  registered: Array<{ key: string; ok: boolean }>;
  deferred?: boolean;
  error?: string;
};

/**
 * Schedules default knowledge WM bindings (pre-compiled, shared tenant).
 * Non-blocking — safe on add-website and tenant-switch hot paths.
 */
export function scheduleKnowledgeWmDefinitionsEnsure(_tenantId: string): WmDefinitionRegistrationResult {
  const ks = knowledgeSourceBaseUrl();
  void fetch(`${ks}/api/wm/knowledge/register-definitions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tenantId: _tenantId }),
    signal: AbortSignal.timeout(5_000),
  }).catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[wm-registration] background schedule failed: ${message}`);
  });

  return {
    attempted: false,
    configured: true,
    registered: [],
    deferred: true,
  };
}

/**
 * @deprecated Use {@link scheduleKnowledgeWmDefinitionsEnsure} on operator hot paths.
 * Retained for admin tooling that needs synchronous registration with custom tenant bindings.
 */
export async function ensureKnowledgeWmDefinitionsForTenant(
  tenantId: string,
  options?: { forceTenantRegistration?: boolean },
): Promise<WmDefinitionRegistrationResult> {
  if (!options?.forceTenantRegistration) {
    return scheduleKnowledgeWmDefinitionsEnsure(tenantId);
  }

  const ks = knowledgeSourceBaseUrl();
  try {
    const res = await fetch(`${ks}/api/wm/knowledge/register-definitions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId, forceTenantRegistration: true }),
      signal: AbortSignal.timeout(60_000),
    });

    const json = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      configured?: boolean;
      registered?: Array<{ key: string; ok: boolean }>;
      error?: string;
    };

    if (!res.ok || json.success === false) {
      const error =
        typeof json.error === 'string'
          ? json.error
          : `Knowledge-source registration failed (${res.status})`;
      console.warn(`[wm-registration] tenant=${tenantId} ${error}`);
      return {
        attempted: true,
        configured: json.configured ?? false,
        registered: json.registered ?? [],
        error,
      };
    }

    const registered = json.registered ?? [];
    const failed = registered.filter((entry) => !entry.ok);
    if (failed.length > 0) {
      const error = `Failed definitions: ${failed.map((entry) => entry.key).join(', ')}`;
      console.warn(`[wm-registration] tenant=${tenantId} ${error}`);
      return {
        attempted: true,
        configured: json.configured !== false,
        registered,
        error,
      };
    }

    return {
      attempted: true,
      configured: json.configured !== false,
      registered,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[wm-registration] tenant=${tenantId} unreachable: ${message}`);
    return {
      attempted: true,
      configured: false,
      registered: [],
      error: message,
    };
  }
}
