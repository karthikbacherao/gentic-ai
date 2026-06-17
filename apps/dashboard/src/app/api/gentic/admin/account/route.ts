import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  name: z.string().min(1).max(128).optional(),
});

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const user = await prisma.user.findUnique({
    where: { id: auth.userId },
    select: {
      id: true,
      email: true,
      name: true,
      appProduct: true,
    },
  });

  if (!user) {
    return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    account: {
      id: user.id,
      email: user.email,
      name: user.name ?? '',
      appProduct: user.appProduct,
      tenantId: auth.tenantId,
      role: auth.role,
    },
  });
}

export async function PATCH(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: auth.userId },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
    },
    select: {
      id: true,
      email: true,
      name: true,
      appProduct: true,
    },
  });

  return NextResponse.json({
    success: true,
    account: {
      id: user.id,
      email: user.email,
      name: user.name ?? '',
      appProduct: user.appProduct,
      tenantId: auth.tenantId,
      role: auth.role,
    },
  });
}
