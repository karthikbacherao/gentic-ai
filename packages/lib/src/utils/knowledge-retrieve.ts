/**
 * Remote knowledge-base retrieval.
 *
 * Checked-in apps keep a URL + id only. Transcript bodies are fetched
 * from the retrieve API and are not stored in git.
 */

import fs from 'fs';
import path from 'path';
import {
  parseKnowledgeMarkdown,
  type KnowledgeBase,
} from './knowledgeParser';

export const DEFAULT_KNOWLEDGE_RETRIEVE_URL =
  'https://www.gentic.in/api/retrieve-knowledge-base';
export const DEFAULT_KNOWLEDGE_BASE_ID = 'contraminds';

const EMPTY_KNOWLEDGE_BASE: KnowledgeBase = {
  podcastInfo: {
    name: 'Knowledge Base',
    host: '',
    description: '',
  },
  episodes: [],
};

export interface KnowledgeRetrieveConfig {
  retrieveUrl: string;
  id: string;
}

function trimEnv(name: string): string {
  return process.env[name]?.trim() ?? '';
}

function readPointerFile(): Partial<KnowledgeRetrieveConfig> {
  const possiblePaths = [
    path.join(process.cwd(), 'src/app/chat/knowledge.md'),
    path.join(
      process.cwd(),
      'apps/askable/src/app/chat/knowledge.md',
    ),
  ];

  for (const pointerPath of possiblePaths) {
    try {
      const raw = fs.readFileSync(pointerPath, 'utf-8').trim();
      if (!raw) {
        continue;
      }
      return parsePointer(raw);
    } catch {
      // Try the next pointer location.
    }
  }

  return {};
}

export function parsePointer(
  raw: string,
): Partial<KnowledgeRetrieveConfig> {
  const lines = raw
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));

  const config: Partial<KnowledgeRetrieveConfig> = {};

  for (const line of lines) {
    if (line.startsWith('http://') || line.startsWith('https://')) {
      try {
        const parsed = new URL(line);
        config.retrieveUrl =
          `${parsed.origin}${parsed.pathname}`;
        const id = parsed.searchParams.get('id')?.trim();
        if (id) {
          config.id = id;
        }
      } catch {
        // Ignore malformed pointer URLs.
      }
      continue;
    }

    const idMatch = line.match(/^id:\s*(.+)$/i);
    if (idMatch?.[1]) {
      config.id = idMatch[1].trim();
    }
  }

  return config;
}

export function resolveKnowledgeRetrieveConfig():
  KnowledgeRetrieveConfig {
  const pointer = readPointerFile();
  const retrieveUrl =
    trimEnv('ASKABLE_KNOWLEDGE_RETRIEVE_URL') ||
    pointer.retrieveUrl ||
    DEFAULT_KNOWLEDGE_RETRIEVE_URL;
  const id =
    trimEnv('ASKABLE_KNOWLEDGE_BASE_ID') ||
    pointer.id ||
    DEFAULT_KNOWLEDGE_BASE_ID;

  return { retrieveUrl, id };
}

function isKnowledgeBase(value: unknown): value is KnowledgeBase {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const record = value as Record<string, unknown>;
  return Array.isArray(record.episodes);
}

function knowledgeBaseFromJson(value: unknown): KnowledgeBase | null {
  if (isKnowledgeBase(value)) {
    return value;
  }
  if (!value || typeof value !== 'object') {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (isKnowledgeBase(record.knowledgeBase)) {
    return record.knowledgeBase;
  }
  if (typeof record.markdown === 'string') {
    return parseKnowledgeMarkdown(record.markdown);
  }
  if (typeof record.content === 'string') {
    return parseKnowledgeMarkdown(record.content);
  }
  return null;
}

export async function fetchKnowledgeBaseFromUrl(
  config: KnowledgeRetrieveConfig = resolveKnowledgeRetrieveConfig(),
): Promise<KnowledgeBase> {
  const requestUrl = new URL(config.retrieveUrl);
  requestUrl.searchParams.set('id', config.id);

  const response = await fetch(requestUrl, {
    headers: {
      Accept: 'application/json, text/markdown, text/plain',
    },
  });

  if (!response.ok) {
    throw new Error(
      `Knowledge retrieve failed (${response.status})`,
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  const body = await response.text();

  if (contentType.includes('application/json')) {
    const parsed = knowledgeBaseFromJson(JSON.parse(body));
    if (!parsed) {
      throw new Error('Knowledge retrieve returned unknown JSON');
    }
    return parsed;
  }

  const trimmed = body.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = knowledgeBaseFromJson(JSON.parse(trimmed));
    if (parsed) {
      return parsed;
    }
  }

  return parseKnowledgeMarkdown(body);
}

export function emptyKnowledgeBase(): KnowledgeBase {
  return {
    podcastInfo: { ...EMPTY_KNOWLEDGE_BASE.podcastInfo },
    episodes: [],
  };
}

let cachedKnowledgeBase: KnowledgeBase | null = null;
let loadingPromise: Promise<KnowledgeBase> | null = null;

export async function loadKnowledgeBase(): Promise<KnowledgeBase> {
  if (cachedKnowledgeBase) {
    return cachedKnowledgeBase;
  }
  if (loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = fetchKnowledgeBaseFromUrl()
    .then((knowledgeBase) => {
      cachedKnowledgeBase = knowledgeBase;
      return knowledgeBase;
    })
    .catch((error) => {
      console.error('Error loading knowledge base:', error);
      return emptyKnowledgeBase();
    })
    .finally(() => {
      loadingPromise = null;
    });

  return loadingPromise;
}
