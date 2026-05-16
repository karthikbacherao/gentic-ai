import { existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

export type PackagedRegistryKind = 'agents' | 'skills' | 'models';

function isExistingDir(path: string): boolean {
  try {
    return existsSync(path) && statSync(path).isDirectory();
  } catch {
    return false;
  }
}

function isExistingFile(path: string): boolean {
  try {
    return existsSync(path) && statSync(path).isFile();
  } catch {
    return false;
  }
}

function defsDirCandidates(kind: PackagedRegistryKind): string[] {
  const rel = join('gentic', 'registry', kind, 'defs');
  const paths: string[] = [];

  const envRoot = process.env.GENTIC_REGISTRY_DEFS_ROOT?.trim();
  if (envRoot) {
    paths.push(join(envRoot, kind, 'defs'));
    paths.push(join(envRoot, kind));
    paths.push(join(envRoot, rel));
  }

  try {
    const require = createRequire(join(process.cwd(), 'package.json'));
    const pkgJson = require.resolve('@repo/lib/package.json');
    const pkgRoot = dirname(pkgJson);
    paths.push(join(pkgRoot, 'src', rel));
    paths.push(join(pkgRoot, 'dist', rel));
  } catch {
    // @repo/lib not resolvable from cwd — try monorepo-relative paths below.
  }

  paths.push(join(process.cwd(), 'packages/lib/src', rel));
  paths.push(join(process.cwd(), '../../packages/lib/src', rel));
  paths.push(join(process.cwd(), '../../../packages/lib/src', rel));

  return paths;
}

/** Resolves packaged registry `defs` directory without **`import.meta`** (safe for agent-runtime CJS typecheck). */
export function resolvePackagedRegistryDefsDir(kind: PackagedRegistryKind): string {
  for (const candidate of defsDirCandidates(kind)) {
    if (isExistingDir(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    `Packaged registry defs not found for "${kind}". Set GENTIC_REGISTRY_DEFS_ROOT or run from the monorepo with packages/lib present.`,
  );
}

/** Path to packaged **`models/defs/registry.yaml`**. */
export function resolvePackagedModelsRegistryPath(): string {
  const yaml = join(resolvePackagedRegistryDefsDir('models'), 'registry.yaml');
  if (!isExistingFile(yaml)) {
    throw new Error(`Packaged models registry.yaml not found at ${yaml}`);
  }
  return yaml;
}
