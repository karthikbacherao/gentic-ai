import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ZodType } from 'zod';
import { parse as parseYaml } from 'yaml';

export function listYamlPathsInDirectory(dir: string): string[] {
  const names = readdirSync(dir);
  return names
    .filter((n) => n.endsWith('.yaml') || n.endsWith('.yml'))
    .map((n) => join(dir, n))
    .filter((p) => {
      try {
        return statSync(p).isFile();
      } catch {
        return false;
      }
    })
    .sort();
}

export function readYamlDocumentSync<T>(filePath: string, schema: ZodType<T>): { ok: true; value: T } | { ok: false; message: string } {
  let raw: string;
  try {
    raw = readFileSync(filePath, 'utf8');
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, message: `read failed: ${msg}` };
  }
  let doc: unknown;
  try {
    doc = parseYaml(raw);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, message: `YAML parse failed: ${msg}` };
  }
  const parsed = schema.safeParse(doc);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.message };
  }
  return { ok: true, value: parsed.data };
}
