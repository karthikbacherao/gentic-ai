/**
 * Server-side knowledge store for /api/retrieve-knowledge-base.
 *
 * Transcript files live outside git, under the local store directory.
 */

import fs from 'fs';
import path from 'path';
import { parseKnowledgeMarkdown } from './knowledgeParser';

const SAFE_ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/;

export function isSafeKnowledgeBaseId(id: string): boolean {
  return SAFE_ID.test(id);
}

function storeDirs(): string[] {
  const configured = process.env.KNOWLEDGE_BASE_STORE_DIR?.trim();
  const dirs = [
    configured,
    path.join(process.cwd(), 'data/knowledge-bases'),
    path.join(process.cwd(), '../../data/knowledge-bases'),
  ];
  return dirs.filter((dir): dir is string => Boolean(dir));
}

function readStoreFile(id: string): {
  markdown?: string;
  json?: unknown;
} | null {
  for (const dir of storeDirs()) {
    const jsonPath = path.join(dir, `${id}.json`);
    const mdPath = path.join(dir, `${id}.md`);
    try {
      if (fs.existsSync(jsonPath)) {
        return {
          json: JSON.parse(fs.readFileSync(jsonPath, 'utf-8')),
        };
      }
    } catch {
      // Try markdown or the next directory.
    }
    try {
      if (fs.existsSync(mdPath)) {
        return {
          markdown: fs.readFileSync(mdPath, 'utf-8'),
        };
      }
    } catch {
      // Try the next directory.
    }
  }
  return null;
}

export function loadStoredKnowledgeBase(id: string): {
  id: string;
  markdown: string;
  knowledgeBase: ReturnType<typeof parseKnowledgeMarkdown>;
} | null {
  if (!isSafeKnowledgeBaseId(id)) {
    return null;
  }

  const stored = readStoreFile(id);
  if (!stored) {
    return null;
  }

  if (stored.markdown) {
    return {
      id,
      markdown: stored.markdown,
      knowledgeBase: parseKnowledgeMarkdown(stored.markdown),
    };
  }

  const markdown =
    typeof stored.json === 'object' &&
    stored.json &&
    'markdown' in stored.json &&
    typeof (stored.json as { markdown?: unknown }).markdown ===
      'string'
      ? (stored.json as { markdown: string }).markdown
      : JSON.stringify(stored.json);

  return {
    id,
    markdown,
    knowledgeBase: parseKnowledgeMarkdown(markdown),
  };
}
