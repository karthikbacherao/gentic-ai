import { randomInt } from 'crypto';
import prisma from '@repo/database';

const AGENT_ID_LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const BASE_SLUG_MAX = 48;
const SUFFIX_LENGTH = 5;
const MAX_SUFFIX_ATTEMPTS = 24;

/** Slugify agent display name into a lowercase table-key base segment. */
export function slugifyAgentBaseId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, BASE_SLUG_MAX);
}

export function randomLetterSuffix(length = SUFFIX_LENGTH): string {
  let suffix = '';
  for (let i = 0; i < length; i += 1) {
    suffix += AGENT_ID_LETTERS[randomInt(AGENT_ID_LETTERS.length)];
  }
  return suffix;
}

function truncateBaseForSuffix(base: string): string {
  const maxBase = BASE_SLUG_MAX - 1 - SUFFIX_LENGTH;
  return base.slice(0, Math.max(1, maxBase)).replace(/-+$/g, '');
}

async function agentIdTaken(id: string): Promise<boolean> {
  const existing = await prisma.askbAgent.findUnique({
    where: { id },
    select: { id: true },
  });
  return Boolean(existing);
}

export type SuggestedAgentId = {
  id: string;
  baseSlug: string;
  usedSuffix: boolean;
  suffix?: string;
};

/**
 * Prefer `{baseSlug}` when free; otherwise `{baseSlug}-{5 letters}`.
 * Agent `id` is the global primary key on `AskbAgent`.
 */
export async function suggestUniqueAgentId(name: string): Promise<SuggestedAgentId> {
  const baseSlug = slugifyAgentBaseId(name.trim());
  if (!baseSlug) {
    return { id: '', baseSlug: '', usedSuffix: false };
  }

  if (!(await agentIdTaken(baseSlug))) {
    return { id: baseSlug, baseSlug, usedSuffix: false };
  }

  const trimmedBase = truncateBaseForSuffix(baseSlug);
  for (let attempt = 0; attempt < MAX_SUFFIX_ATTEMPTS; attempt += 1) {
    const suffix = randomLetterSuffix();
    const id = `${trimmedBase}-${suffix}`;
    if (!(await agentIdTaken(id))) {
      return { id, baseSlug, usedSuffix: true, suffix };
    }
  }

  const fallbackSuffix = randomLetterSuffix();
  const id = `${trimmedBase}-${fallbackSuffix}`;
  return { id, baseSlug, usedSuffix: true, suffix: fallbackSuffix };
}
