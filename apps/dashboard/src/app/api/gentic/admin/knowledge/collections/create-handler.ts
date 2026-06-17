import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import { invalidateModelCache } from '@repo/prisma-extension-redis';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';

const createSchema = z.object({
  name: z.string().min(1).max(128),
  key: z.string().min(1).max(64).optional(),
  description: z.string().max(512).optional(),
  crawlMode: z.enum(['BASIC', 'SITEMAP', 'FULL_SITE']).optional(),
  maxPages: z.number().int().positive().optional(),
  isDefault: z.boolean().optional(),
});

function slugifyCollectionKey(name: string): string {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'collection';
}

export async function postKnowledgeCollection(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
  }

  const baseKey = parsed.data.key?.trim() || slugifyCollectionKey(parsed.data.name);
  let key = baseKey;
  let suffix = 1;
  while (
    await prisma.askbKnowledgeCollection.findFirst({
      where: { tenantId: auth.tenantId, key },
      select: { id: true },
    })
  ) {
    suffix += 1;
    key = `${baseKey}-${suffix}`.slice(0, 64);
  }

  const existingCount = await prisma.askbKnowledgeCollection.count({
    where: { tenantId: auth.tenantId, status: 'active' },
  });
  const isDefault = parsed.data.isDefault ?? existingCount === 0;

  if (isDefault) {
    await prisma.askbKnowledgeCollection.updateMany({
      where: { tenantId: auth.tenantId, isDefault: true },
      data: { isDefault: false },
    });
  }

  const collection = await prisma.askbKnowledgeCollection.create({
    data: {
      tenantId: auth.tenantId,
      userId: auth.userId,
      key,
      name: parsed.data.name.trim(),
      description: parsed.data.description?.trim() || null,
      status: 'active',
      crawlMode: parsed.data.crawlMode ?? 'BASIC',
      maxPages: parsed.data.maxPages ?? null,
      isDefault,
    },
    select: {
      id: true,
      key: true,
      name: true,
      crawlMode: true,
      maxPages: true,
      isDefault: true,
    },
  });

  await invalidateModelCache('askbKnowledgeCollection');

  return NextResponse.json({ success: true, collection }, { status: 201 });
}
