import { knowledgeSourceBaseUrl } from '@/lib/gentic/admin/service-urls';

export function scheduleKnowledgeWmDefinitionsEnsure(tenantId: string): void {
  const ks = knowledgeSourceBaseUrl();
  void fetch(`${ks}/api/wm/knowledge/register-definitions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tenantId }),
    signal: AbortSignal.timeout(5_000),
  }).catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[gentic/wm-registration] background schedule failed: ${message}`);
  });
}
