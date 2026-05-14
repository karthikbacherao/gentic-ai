/**
 * Optional operator / CI check (**W15**): every **`*.md`** under **`content/workflows/`** (or **`WORKFLOW_MANAGER_VERIFY_DEFINITIONS_DIR`**)
 * has at least one **`AskableWmDefinition`** row for **`tenantId`** on the target WM (**`GET /api/v1/definitions`**).
 *
 * Env (all required to run; otherwise exits **0** with a skip message):
 * - **`WORKFLOW_MANAGER_VERIFY_DEFINITIONS_BASE_URL`** — WM origin (no trailing slash)
 * - **`WORKFLOW_MANAGER_VERIFY_DEFINITIONS_TOKEN`** — Bearer (**`WORKFLOW_MANAGER_API_TOKEN`** on WM), or JWT if WM is configured for JWT-only read
 * - **`WORKFLOW_MANAGER_VERIFY_DEFINITIONS_TENANT_ID`** — tenant to match (default **`workflowManagerLocal`**)
 *
 * Exit **1** if any local Markdown **`definitionKey`** is missing from WM for that tenant.
 *
 * Run: **`npm run wm:verify-definitions-registered --workspace workflow-manager`**
 */
import { readdir } from 'node:fs/promises';
import path from 'node:path';

function definitionsDir(): string {
  const override = process.env.WORKFLOW_MANAGER_VERIFY_DEFINITIONS_DIR?.trim();
  if (override) return path.resolve(override);
  return path.join(process.cwd(), 'content', 'workflows');
}

async function main(): Promise<void> {
  const baseUrl = process.env.WORKFLOW_MANAGER_VERIFY_DEFINITIONS_BASE_URL?.trim().replace(/\/+$/, '');
  const token = process.env.WORKFLOW_MANAGER_VERIFY_DEFINITIONS_TOKEN?.trim();
  const tenantId = process.env.WORKFLOW_MANAGER_VERIFY_DEFINITIONS_TENANT_ID?.trim() || 'workflowManagerLocal';

  if (!baseUrl || !token) {
    console.log(
      '[wm:verify-definitions-registered] Skip: set WORKFLOW_MANAGER_VERIFY_DEFINITIONS_BASE_URL and WORKFLOW_MANAGER_VERIFY_DEFINITIONS_TOKEN',
    );
    process.exit(0);
  }

  const dir = definitionsDir();
  let names: string[];
  try {
    names = await readdir(dir);
  } catch (e) {
    console.error(`[wm:verify-definitions-registered] Cannot read definitions dir ${dir}:`, e);
    process.exit(1);
  }

  const mdFiles = names.filter((n) => n.endsWith('.md')).sort();
  if (mdFiles.length === 0) {
    console.log(`[wm:verify-definitions-registered] No .md files in ${dir}`);
    process.exit(0);
  }

  const res = await fetch(`${baseUrl}/api/v1/definitions`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`[wm:verify-definitions-registered] GET definitions HTTP ${res.status}: ${text.slice(0, 500)}`);
    process.exit(1);
  }

  let definitions: Array<{ tenantId?: string; definitionKey?: string }> = [];
  try {
    const j = JSON.parse(text) as { definitions?: unknown };
    if (Array.isArray(j.definitions)) definitions = j.definitions as typeof definitions;
  } catch {
    console.error('[wm:verify-definitions-registered] Invalid JSON from WM');
    process.exit(1);
  }

  const keysOnWm = new Set(
    definitions.filter((d) => d.tenantId === tenantId && typeof d.definitionKey === 'string').map((d) => d.definitionKey!),
  );

  const missing: string[] = [];
  for (const file of mdFiles) {
    const key = path.basename(file, '.md');
    if (!keysOnWm.has(key)) missing.push(key);
  }

  if (missing.length > 0) {
    console.error(
      `[wm:verify-definitions-registered] Missing on WM for tenantId=${tenantId}: ${missing.join(', ')}`,
    );
    process.exit(1);
  }

  console.log(
    `[wm:verify-definitions-registered] OK — ${mdFiles.length} Markdown file(s) under ${dir} have at least one definition row on WM for ${tenantId}.`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
