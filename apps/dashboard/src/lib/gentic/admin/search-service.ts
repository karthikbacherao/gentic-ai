import prisma from '@repo/database';

export type GenticSearchResult = {
  id: string;
  kind: 'agent' | 'collection' | 'workflow';
  title: string;
  subtitle: string;
  href: string;
};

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
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take,
      select: { id: true, name: true, type: true, status: true },
    }),
    prisma.askbKnowledgeCollection.findMany({
      where: {
        tenantId,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { key: { contains: q, mode: 'insensitive' } },
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take,
      select: { id: true, name: true, key: true },
    }),
    prisma.askableWmDefinition.findMany({
      where: {
        tenantId,
        definitionKey: { contains: q, mode: 'insensitive' },
      },
      orderBy: { updatedAt: 'desc' },
      take,
      select: { id: true, definitionKey: true, status: true },
    }),
  ]);

  return [
    ...agents.map((row) => ({
      id: row.id,
      kind: 'agent' as const,
      title: row.name,
      subtitle: `${row.type} · ${row.status}`,
      href: `/agents/${row.id}`,
    })),
    ...collections.map((row) => ({
      id: row.id,
      kind: 'collection' as const,
      title: row.name,
      subtitle: row.key,
      href: '/knowledge',
    })),
    ...workflows.map((row) => ({
      id: row.id,
      kind: 'workflow' as const,
      title: row.definitionKey,
      subtitle: row.status,
      href: '/workflows',
    })),
  ].slice(0, limit);
}
