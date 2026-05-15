import { existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listYamlPathsInDirectory, readYamlDocumentSync } from '../internal/fs-yaml';
import type { RegistryLoadError, RegistryLoadResult } from '../types';
import { agentDefinitionSchema, type AgentDefinition } from './schemas';

const moduleDir = dirname(fileURLToPath(import.meta.url));

/** Default packaged agent defs directory (this package ships `defs/*.yaml`). */
export const DEFAULT_AGENTS_DEFS_DIR = join(moduleDir, 'defs');

export type AgentsRegistry = {
  readonly agents: ReadonlyMap<string, AgentDefinition>;
  get(agentId: string): AgentDefinition | undefined;
  list(): AgentDefinition[];
};

function buildAgentsRegistry(agents: ReadonlyMap<string, AgentDefinition>): AgentsRegistry {
  return {
    agents,
    get(agentId: string) {
      return agents.get(agentId);
    },
    list() {
      return [...agents.values()];
    },
  };
}

/**
 * Load all `*.yaml` / `*.yml` files from `defsDir` as agent definitions (one agent per file).
 * Duplicate `agentId` values are reported as errors.
 */
export function loadAgentsRegistryFromDir(defsDir: string): RegistryLoadResult<AgentsRegistry> {
  const errors: RegistryLoadError[] = [];
  if (!existsSync(defsDir) || !statSync(defsDir).isDirectory()) {
    return { ok: false, errors: [{ path: defsDir, message: 'defs directory missing or not a directory' }] };
  }
  const paths = listYamlPathsInDirectory(defsDir);
  const byId = new Map<string, AgentDefinition>();
  for (const filePath of paths) {
    const parsed = readYamlDocumentSync(filePath, agentDefinitionSchema);
    if (!parsed.ok) {
      errors.push({ path: filePath, message: parsed.message });
      continue;
    }
    const def = parsed.value;
    if (byId.has(def.agentId)) {
      errors.push({ path: filePath, message: `duplicate agentId "${def.agentId}"` });
      continue;
    }
    byId.set(def.agentId, agentDefinitionSchema.parse(def));
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, value: buildAgentsRegistry(byId) };
}

/** Convenience: load packaged default agent defs. */
export function loadDefaultAgentsRegistry(): RegistryLoadResult<AgentsRegistry> {
  return loadAgentsRegistryFromDir(DEFAULT_AGENTS_DEFS_DIR);
}
