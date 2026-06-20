import prisma from '@repo/database';
import type { GenticResourceSearchResult } from '@/lib/gentic/search/types';

export type GenticSearchResult = GenticResourceSearchResult;

function readAgentDescription(configuration: unknown): string | null {
  if (!configuration || typeof configuration !== 'object' || Array.isArray(configuration)) {
    return null;
  }

  const config = configuration as Record<string, unknown>;
  if (typeof config.description === 'string' && config.description.trim()) {
    return config.description.trim();
  }
  if (typeof config.usageExplanation === 'string' && config.usageExplanation.trim()) {
    return config.usageExplanation.trim();
  }
  return null;
}

function workflowPreview(sourceMarkdown: string | null | undefined): string | null {
  if (!sourceMarkdown?.trim()) {
    return null;
  }

  const line = sourceMarkdown
    .split('\n')
    .map((value) => value.trim())
    .find((value) => value.length > 0 && !value.startsWith('#'));

  const preview = (line ?? sourceMarkdown.trim()).replace(/^#+\s*/, '');
  return preview.length > 140 ? `${preview.slice(0, 137)}…` : preview;
}

export async function searchGenticOperatorResources(
  tenantId: string,
  query: string,
  limit = 20,
): Promise<GenticSearchResult[]> {
  const q = query.trim();
  if (!q || q.length < 2) {
    return [];
  }

  const take = Math.min(10, Math.floor(limit / 3) + 1);

  const [agents, collections, workflows] = await Promise.all([
    prisma.askbAgent.findMany({
      where: {
        tenantId,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { type: { contains: q, mode: 'insensitive' } },
          {
            configuration: {
              path: ['description'],
              string_contains: q,
              mode: 'insensitive',
            },
          },
          {
            configuration: {
              path: ['usageExplanation'],
              string_contains: q,
              mode: 'insensitive',
            },
          },
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take,
      select: { id: true, name: true, type: true, status: true, configuration: true },
    }),
    prisma.askbKnowledgeCollection.findMany({
      where: {
        tenantId,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { key: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take,
      select: { id: true, name: true, key: true, description: true },
    }),
    prisma.askableWmDefinition.findMany({
      where: {
        tenantId,
        OR: [
          { definitionKey: { contains: q, mode: 'insensitive' } },
          { definitionVersion: { contains: q, mode: 'insensitive' } },
          { sourceMarkdown: { contains: q, mode: 'insensitive' } },
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take,
      select: {
        id: true,
        definitionKey: true,
        definitionVersion: true,
        status: true,
        sourceMarkdown: true,
      },
    }),
  ]);

  return [
    ...agents.map((row) => {
      const description = readAgentDescription(row.configuration);
      return {
        id: row.id,
        kind: 'agent' as const,
        name: row.name,
        shortDescription: description ?? `${row.type} · ${row.status}`,
        href: `/agents/${row.id}`,
      };
    }),
    ...collections.map((row) => ({
      id: row.id,
      kind: 'collection' as const,
      name: row.name,
      shortDescription: row.description?.trim() || row.key,
      href: '/knowledge',
    })),
    ...workflows.map((row) => ({
      id: row.id,
      kind: 'workflow' as const,
      name: row.definitionKey,
      shortDescription:
        workflowPreview(row.sourceMarkdown) ??
        `${row.definitionVersion} · ${row.status.toLowerCase()}`,
      href: '/workflows',
    })),
  ].slice(0, limit);
}
