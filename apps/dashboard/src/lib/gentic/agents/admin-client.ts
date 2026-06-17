import type {
  GenticAgentRecord,
  GenticKnowledgeCollectionRow,
  GenticSkillCatalogEntry,
  GenticSourceBindingRow,
  PatchGenticAgentInput,
} from '@/lib/gentic/agents/types';

const base = '/api/gentic/admin';

async function genticFetch<T>(path: string, headers: Record<string, string>, init?: RequestInit): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...headers, ...init?.headers },
    cache: 'no-store',
  });
  const json = (await response.json()) as { success?: boolean; error?: string };
  if (!response.ok) {
    throw new Error(json.error ?? `Request failed (${response.status})`);
  }
  return json as T;
}

export async function fetchGenticAgent(
  headers: Record<string, string>,
  agentId: string,
): Promise<GenticAgentRecord> {
  const json = await genticFetch<{ agent: GenticAgentRecord }>(`/agents/${encodeURIComponent(agentId)}`, headers);
  return json.agent;
}

export async function patchGenticAgent(
  headers: Record<string, string>,
  agentId: string,
  body: PatchGenticAgentInput,
): Promise<GenticAgentRecord> {
  const json = await genticFetch<{ agent: GenticAgentRecord }>(
    `/agents/${encodeURIComponent(agentId)}`,
    headers,
    { method: 'PATCH', body: JSON.stringify(body) },
  );
  return json.agent;
}

export async function fetchGenticAgents(headers: Record<string, string>): Promise<GenticAgentRecord[]> {
  const json = await genticFetch<{ agents: GenticAgentRecord[] }>('/agents', headers);
  return json.agents ?? [];
}

export async function fetchSkillsCatalog(headers: Record<string, string>): Promise<GenticSkillCatalogEntry[]> {
  const json = await genticFetch<{ skills: GenticSkillCatalogEntry[] }>('/skills', headers);
  return json.skills ?? [];
}

export async function fetchKnowledgeCollectionsAndBindings(
  headers: Record<string, string>,
): Promise<{ collections: GenticKnowledgeCollectionRow[]; bindings: GenticSourceBindingRow[] }> {
  const json = await genticFetch<{
    collections: GenticKnowledgeCollectionRow[];
    bindings: GenticSourceBindingRow[];
  }>('/knowledge/collections', headers);
  return {
    collections: json.collections ?? [],
    bindings: json.bindings ?? [],
  };
}
