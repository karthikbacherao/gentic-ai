import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';
import { GENTIC_TEAM_ROLES, type GenticTeamRole } from '@/lib/gentic/settings/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isTeamRole(value: string): value is GenticTeamRole {
  return (GENTIC_TEAM_ROLES as readonly string[]).includes(value);
}

type RouteContext = { params: Promise<{ memberId: string }> };

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  if (auth.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Admin role required' }, { status: 403 });
  }

  const { memberId } = await context.params;

  let body: { role?: string; isActive?: boolean };
  try {
    body = (await request.json()) as { role?: string; isActive?: boolean };
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  const existing = await prisma.askbUserRole.findFirst({
    where: { id: memberId, tenantId: auth.tenantId },
  });
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Team member not found' }, { status: 404 });
  }

  if (existing.email === auth.email && body.isActive === false) {
    return NextResponse.json(
      { success: false, error: 'You cannot deactivate your own access' },
      { status: 400 },
    );
  }

  if (existing.email === auth.email && body.role && body.role !== 'admin') {
    return NextResponse.json(
      { success: false, error: 'You cannot demote your own admin role' },
      { status: 400 },
    );
  }

  if (body.role && !isTeamRole(body.role)) {
    return NextResponse.json(
      { success: false, error: `Role must be one of: ${GENTIC_TEAM_ROLES.join(', ')}` },
      { status: 400 },
    );
  }

  const member = await prisma.askbUserRole.update({
    where: { id: memberId },
    data: {
      ...(body.role ? { role: body.role } : {}),
      ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
    },
  });

  return NextResponse.json({
    success: true,
    member: {
      id: member.id,
      email: member.email,
      role: member.role,
      isActive: member.isActive,
      createdAt: member.createdAt.toISOString(),
      updatedAt: member.updatedAt.toISOString(),
      isCurrentUser: member.email === auth.email,
    },
  });
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  if (auth.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Admin role required' }, { status: 403 });
  }

  const { memberId } = await context.params;

  const existing = await prisma.askbUserRole.findFirst({
    where: { id: memberId, tenantId: auth.tenantId },
  });
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Team member not found' }, { status: 404 });
  }

  if (existing.email === auth.email) {
    return NextResponse.json(
      { success: false, error: 'You cannot remove your own access' },
      { status: 400 },
    );
  }

  const member = await prisma.askbUserRole.update({
    where: { id: memberId },
    data: { isActive: false },
  });

  return NextResponse.json({
    success: true,
    member: {
      id: member.id,
      email: member.email,
      role: member.role,
      isActive: member.isActive,
      createdAt: member.createdAt.toISOString(),
      updatedAt: member.updatedAt.toISOString(),
      isCurrentUser: false,
    },
  });
}
