import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ keyId: string }> },
): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const { keyId } = await context.params;

  const existing = await prisma.apiKey.findFirst({
    where: { id: keyId, userId: auth.userId },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ success: false, error: 'API key not found' }, { status: 404 });
  }

  await prisma.apiKey.delete({ where: { id: keyId } });

  return NextResponse.json({ success: true, keyId });
}
