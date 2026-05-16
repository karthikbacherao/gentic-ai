import { existsSync, statSync } from 'node:fs';
import { readYamlDocumentSync } from '../internal/fs-yaml';
import { resolvePackagedModelsRegistryPath } from '../internal/packaged-defs-path';
import type { RegistryLoadError, RegistryLoadResult } from '../types';
import { modelsRegistryFileSchema, type ModelPresetSpec, type ModelsRegistryFile } from './schemas';

let defaultModelsRegistryPathCache: string | undefined;

/** Packaged single-file models registry (`registry.yaml`). Lazy — safe for wm-dispatch-bridge startup. */
export function getDefaultModelsRegistryPath(): string {
  defaultModelsRegistryPathCache ??= resolvePackagedModelsRegistryPath();
  return defaultModelsRegistryPathCache;
}

export type ModelsRegistry = {
  readonly file: ModelsRegistryFile;
  /** Resolve preset id for a task key, falling back to optional default preset id. */
  resolvePresetIdForTask(taskKey: string, fallbackPresetId?: string): string | undefined;
  getPreset(presetId: string): ModelPresetSpec | undefined;
  listPresetIds(): string[];
};

function buildModelsRegistry(file: ModelsRegistryFile): ModelsRegistry {
  return {
    file,
    resolvePresetIdForTask(taskKey: string, fallbackPresetId?: string) {
      return file.taskDefaults[taskKey] ?? fallbackPresetId;
    },
    getPreset(presetId: string) {
      return file.presets[presetId];
    },
    listPresetIds() {
      return Object.keys(file.presets);
    },
  };
}

export function loadModelsRegistryFromPath(registryYamlPath: string): RegistryLoadResult<ModelsRegistry> {
  if (!existsSync(registryYamlPath) || !statSync(registryYamlPath).isFile()) {
    return {
      ok: false,
      errors: [{ path: registryYamlPath, message: 'models registry file missing or not a file' }],
    };
  }
  const parsed = readYamlDocumentSync(registryYamlPath, modelsRegistryFileSchema);
  if (parsed.ok === false) {
    return { ok: false, errors: [{ path: registryYamlPath, message: parsed.message }] };
  }
  const file = modelsRegistryFileSchema.parse(parsed.value);
  const errors: RegistryLoadError[] = [];
  for (const [taskKey, presetId] of Object.entries(file.taskDefaults ?? {})) {
    if (!file.presets[presetId]) {
      errors.push({
        path: registryYamlPath,
        message: `taskDefaults["${taskKey}"] references unknown preset "${presetId}"`,
      });
    }
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, value: buildModelsRegistry(file) };
}

export function loadDefaultModelsRegistry(): RegistryLoadResult<ModelsRegistry> {
  return loadModelsRegistryFromPath(getDefaultModelsRegistryPath());
}
