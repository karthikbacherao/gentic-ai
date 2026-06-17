import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import prisma from '@repo/database';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const createSchema = z.object({
  name: z.string().min(1).max(128),
});

function generateApiKey(): string {
  return `gentic_${randomBytes(24).toString('hex')}`;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const keys = await prisma.apiKey.findMany({
    where: { userId: auth.userId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      key: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({
    success: true,
    keys: keys.map((row) => ({
      id: row.id,
      name: row.name,
      prefix: `${row.key.slice(0, 12)}…`,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
  }

  const key = generateApiKey();
  const created = await prisma.apiKey.create({
    data: {
      name: parsed.data.name.trim(),
      key,
      userId: auth.userId,
    },
    select: {
      id: true,
      name: true,
      key: true,
      createdAt: true,
    },
  });

  return NextResponse.json(
    {
      success: true,
      key: {
        id: created.id,
        name: created.name,
        secret: created.key,
        createdAt: created.createdAt.toISOString(),
      },
    },
    { status: 201 },
  );
}
