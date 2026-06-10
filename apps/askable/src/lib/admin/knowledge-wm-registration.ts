import { knowledgeSourceBaseUrl } from '@/lib/admin/service-urls';

export type WmDefinitionRegistrationResult = {
  attempted: boolean;
  configured: boolean;
  registered: Array<{ key: string; ok: boolean }>;
  error?: string;
};

/**
 * Registers knowledge ingest WM definitions for a tenant via knowledge-source.
 * Idempotent — safe to call when switching to an existing tenant.
 */
export async function ensureKnowledgeWmDefinitionsForTenant(
  tenantId: string,
): Promise<WmDefinitionRegistrationResult> {
  const ks = knowledgeSourceBaseUrl();
  try {
    const res = await fetch(`${ks}/api/wm/knowledge/register-definitions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId }),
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
