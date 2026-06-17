import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import { invalidateModelCache } from '@repo/prisma-extension-redis';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  name: z.string().min(1).max(128).optional(),
  description: z.string().max(512).nullable().optional(),
  crawlMode: z.enum(['BASIC', 'SITEMAP', 'FULL_SITE']).optional(),
  maxPages: z.number().int().positive().nullable().optional(),
  isDefault: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ collectionId: string }> },
): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const { collectionId } = await context.params;
  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
  }

  const existing = await prisma.askbKnowledgeCollection.findFirst({
    where: { id: collectionId, tenantId: auth.tenantId, status: 'active' },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Collection not found' }, { status: 404 });
  }

  if (parsed.data.isDefault) {
    await prisma.askbKnowledgeCollection.updateMany({
      where: { tenantId: auth.tenantId, isDefault: true },
      data: { isDefault: false },
    });
  }

  const collection = await prisma.askbKnowledgeCollection.update({
    where: { id: collectionId },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description }
        : {}),
      ...(parsed.data.crawlMode ? { crawlMode: parsed.data.crawlMode } : {}),
      ...(parsed.data.maxPages !== undefined ? { maxPages: parsed.data.maxPages } : {}),
      ...(parsed.data.isDefault !== undefined ? { isDefault: parsed.data.isDefault } : {}),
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

  return NextResponse.json({ success: true, collection });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ collectionId: string }> },
): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const { collectionId } = await context.params;

  const existing = await prisma.askbKnowledgeCollection.findFirst({
    where: { id: collectionId, tenantId: auth.tenantId, status: 'active' },
    select: { id: true, isDefault: true },
  });
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Collection not found' }, { status: 404 });
  }

  await prisma.askbKnowledgeCollection.update({
    where: { id: collectionId },
    data: { status: 'archived', isDefault: false },
  });

  if (existing.isDefault) {
    const nextDefault = await prisma.askbKnowledgeCollection.findFirst({
      where: { tenantId: auth.tenantId, status: 'active', id: { not: collectionId } },
      orderBy: { updatedAt: 'desc' },
      select: { id: true },
    });
    if (nextDefault) {
      await prisma.askbKnowledgeCollection.update({
        where: { id: nextDefault.id },
        data: { isDefault: true },
      });
    }
  }

  await invalidateModelCache('askbKnowledgeCollection');

  return NextResponse.json({ success: true, collectionId });
}
