import { existsSync, statSync } from 'node:fs';
import { listYamlPathsInDirectory, readYamlDocumentSync } from '../internal/fs-yaml';
import { resolvePackagedRegistryDefsDir } from '../internal/packaged-defs-path';
import type { RegistryLoadError, RegistryLoadResult } from '../types';
import { skillDefinitionSchema, type SkillDefinition } from './schemas';

let defaultSkillsDefsDirCache: string | undefined;

export function getDefaultSkillsDefsDir(): string {
  defaultSkillsDefsDirCache ??= resolvePackagedRegistryDefsDir('skills');
  return defaultSkillsDefsDirCache;
}

export type SkillsRegistry = {
  readonly skills: ReadonlyMap<string, SkillDefinition>;
  get(skillId: string): SkillDefinition | undefined;
  list(): SkillDefinition[];
};

function buildSkillsRegistry(skills: ReadonlyMap<string, SkillDefinition>): SkillsRegistry {
  return {
    skills,
    get(skillId: string) {
      return skills.get(skillId);
    },
    list() {
      return [...skills.values()];
    },
  };
}

export function loadSkillsRegistryFromDir(defsDir: string): RegistryLoadResult<SkillsRegistry> {
  const errors: RegistryLoadError[] = [];
  if (!existsSync(defsDir) || !statSync(defsDir).isDirectory()) {
    return { ok: false, errors: [{ path: defsDir, message: 'defs directory missing or not a directory' }] };
  }
  const paths = listYamlPathsInDirectory(defsDir);
  const byId = new Map<string, SkillDefinition>();
  for (const filePath of paths) {
    const parsed = readYamlDocumentSync(filePath, skillDefinitionSchema);
    if (parsed.ok === false) {
      errors.push({ path: filePath, message: parsed.message });
      continue;
    }
    const def = parsed.value;
    if (byId.has(def.skillId)) {
      errors.push({ path: filePath, message: `duplicate skillId "${def.skillId}"` });
      continue;
    }
    byId.set(def.skillId, skillDefinitionSchema.parse(def));
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, value: buildSkillsRegistry(byId) };
}

export function loadDefaultSkillsRegistry(): RegistryLoadResult<SkillsRegistry> {
  return loadSkillsRegistryFromDir(getDefaultSkillsDefsDir());
}
