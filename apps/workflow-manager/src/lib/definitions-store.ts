import fs from 'node:fs/promises';
import path from 'node:path';
import { getWorkflowDefinitionsDir } from '@/lib/env';

const ID_RE = /^[a-z0-9][a-z0-9-]{0,126}$/;

export function assertValidDefinitionId(id: string): void {
  if (!ID_RE.test(id)) {
    throw new Error(
      'Invalid workflow id: use lowercase letters, digits, hyphen; max 127 chars; must start with letter or digit.',
    );
  }
}

async function ensureDir(dir: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
}

export async function listDefinitionIds(): Promise<string[]> {
  const dir = getWorkflowDefinitionsDir();
  await ensureDir(dir);
  const names = await fs.readdir(dir);
  return names
    .filter((n) => n.endsWith('.md') && !n.startsWith('_'))
    .map((n) => n.replace(/\.md$/i, ''))
    .sort();
}

export async function readDefinitionMarkdown(id: string): Promise<string> {
  assertValidDefinitionId(id);
  const dir = getWorkflowDefinitionsDir();
  const file = path.join(dir, `${id}.md`);
  try {
    return await fs.readFile(file, 'utf8');
  } catch (e: unknown) {
    const err = e as NodeJS.ErrnoException;
    if (err?.code === 'ENOENT') {
      throw new Error(`Workflow definition not found: ${id}`);
    }
    throw e;
  }
}

export async function writeDefinitionMarkdown(id: string, content: string): Promise<void> {
  assertValidDefinitionId(id);
  const dir = getWorkflowDefinitionsDir();
  await ensureDir(dir);
  const file = path.join(dir, `${id}.md`);
  await fs.writeFile(file, content, 'utf8');
}

export async function createDefinitionIfMissing(id: string, initialContent: string): Promise<boolean> {
  assertValidDefinitionId(id);
  const dir = getWorkflowDefinitionsDir();
  await ensureDir(dir);
  const file = path.join(dir, `${id}.md`);
  try {
    await fs.access(file);
    return false;
  } catch {
    await fs.writeFile(file, initialContent, 'utf8');
    return true;
  }
}
