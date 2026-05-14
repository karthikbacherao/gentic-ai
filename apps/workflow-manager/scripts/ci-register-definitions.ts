/**
 * CI / operator: **`POST`** each **`*.md`** under **`content/workflows/`** (or **`WORKFLOW_MANAGER_CI_DEFINITIONS_DIR`**)
 * to a running Workflow Manager **`POST /api/v1/definitions`**.
 *
 * Env (required to run; otherwise exits **0** with a skip message):
 * - **`WORKFLOW_MANAGER_CI_REGISTER_BASE_URL`** — WM origin (e.g. `https://wm.example.com`, no trailing slash required)
 * - **`WORKFLOW_MANAGER_CI_REGISTER_TOKEN`** — Bearer token (**`WORKFLOW_MANAGER_API_TOKEN`** on WM)
 *
 * Optional:
 * - **`WORKFLOW_MANAGER_CI_TENANT_ID`** — default **`workflowManagerLocal`**
 * - **`WORKFLOW_MANAGER_CI_DEFINITIONS_DIR`** — absolute path to Markdown folder
 * - **`WORKFLOW_MANAGER_CI_WORKFLOW_CLASS`** — **`SYSTEM`** \| **`TENANT`** (default **TENANT**)
 * - **`WORKFLOW_MANAGER_CI_SYSTEM_REGISTRATION_SECRET`** — when **`WORKFLOW_MANAGER_CI_WORKFLOW_CLASS=SYSTEM`**, send as header **`X-WM-System-Registration`** (must match target WM **`WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET`**)
 *
 * New versions require WM to compile Markdown (**Gemini** on WM). Idempotent: same bytes → same **`definitionVersion`**.
 *
 * Run: **`npm run wm:ci-register-definitions --workspace workflow-manager`**
 */
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

function definitionVersionFromContent(content: string): string {
  const h = createHash('sha256').update(content, 'utf8').digest('hex').slice(0, 24);
  return `sha256-${h}`;
}

function definitionsDir(): string {
  const override = process.env.WORKFLOW_MANAGER_CI_DEFINITIONS_DIR?.trim();
  if (override) return path.resolve(override);
  return path.join(process.cwd(), 'content', 'workflows');
}

async function main(): Promise<void> {
  const baseUrl = process.env.WORKFLOW_MANAGER_CI_REGISTER_BASE_URL?.trim().replace(/\/+$/, '');
  const token = process.env.WORKFLOW_MANAGER_CI_REGISTER_TOKEN?.trim();
  const tenantId = process.env.WORKFLOW_MANAGER_CI_TENANT_ID?.trim() || 'workflowManagerLocal';
  const workflowClassRaw = process.env.WORKFLOW_MANAGER_CI_WORKFLOW_CLASS?.trim().toUpperCase();
  const workflowClass = workflowClassRaw === 'SYSTEM' ? 'SYSTEM' : 'TENANT';
  const systemRegistrationSecret = process.env.WORKFLOW_MANAGER_CI_SYSTEM_REGISTRATION_SECRET?.trim();

  if (!baseUrl || !token) {
    console.log(
      '[wm:ci-register-definitions] Skip: set WORKFLOW_MANAGER_CI_REGISTER_BASE_URL and WORKFLOW_MANAGER_CI_REGISTER_TOKEN',
    );
    process.exit(0);
  }

  const dir = definitionsDir();
  let names: string[];
  try {
    names = await readdir(dir);
  } catch (e) {
    console.error(`[wm:ci-register-definitions] Cannot read definitions dir ${dir}:`, e);
    process.exit(1);
  }

  const mdFiles = names.filter((n) => n.endsWith('.md')).sort();
  if (mdFiles.length === 0) {
    console.log(`[wm:ci-register-definitions] No .md files in ${dir}`);
    process.exit(0);
  }

  const results: Array<{ file: string; key: string; ok: boolean; status: number; detail?: string }> = [];

  for (const file of mdFiles) {
    const definitionKey = path.basename(file, '.md');
    const full = path.join(dir, file);
    const sourceMarkdown = await readFile(full, 'utf8');
    const definitionVersion = definitionVersionFromContent(sourceMarkdown);

    const res = await fetch(`${baseUrl}/api/v1/definitions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(workflowClass === 'SYSTEM' && systemRegistrationSecret
          ? { 'X-WM-System-Registration': systemRegistrationSecret }
          : {}),
      },
      body: JSON.stringify({
        tenantId,
        definitionKey,
        definitionVersion,
        workflowClass,
        sourceMarkdown,
        status: 'PUBLISHED',
        registrationSource: 'workflow-manager-ci',
      }),
    });

    const text = await res.text();
    let detail = text.slice(0, 500);
    try {
      const j = JSON.parse(text) as { error?: string };
      if (j.error) detail = j.error;
    } catch {
      /* keep slice */
    }

    results.push({
      file,
      key: definitionKey,
      ok: res.ok,
      status: res.status,
      detail,
    });

    if (!res.ok) {
      console.error(`[wm:ci-register-definitions] FAIL ${definitionKey} HTTP ${res.status}: ${detail}`);
    } else {
      console.log(`[wm:ci-register-definitions] OK ${definitionKey} (${definitionVersion})`);
    }
  }

  const failed = results.filter((r) => !r.ok);
  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
