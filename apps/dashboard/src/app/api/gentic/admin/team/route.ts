import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';
import { GENTIC_TEAM_ROLES, type GenticTeamRole } from '@/lib/gentic/settings/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isTeamRole(value: string): value is GenticTeamRole {
  return (GENTIC_TEAM_ROLES as readonly string[]).includes(value);
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const members = await prisma.askbUserRole.findMany({
    where: { tenantId: auth.tenantId },
    orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }],
  });

  return NextResponse.json({
    success: true,
    tenantId: auth.tenantId,
    members: members.map((row) => ({
      id: row.id,
      email: row.email,
      role: row.role,
      isActive: row.isActive,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      isCurrentUser: row.email === auth.email,
    })),
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  if (auth.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Admin role required' }, { status: 403 });
  }

  let body: { email?: string; role?: string };
  try {
    body = (await request.json()) as { email?: string; role?: string };
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  const email = body.email ? normalizeEmail(body.email) : '';
  const role = body.role ?? 'viewer';

  if (!email || !email.includes('@')) {
    return NextResponse.json({ success: false, error: 'Valid email is required' }, { status: 400 });
  }
  if (!isTeamRole(role)) {
    return NextResponse.json(
      { success: false, error: `Role must be one of: ${GENTIC_TEAM_ROLES.join(', ')}` },
      { status: 400 },
    );
  }

  const member = await prisma.askbUserRole.upsert({
    where: {
      email_tenantId: { email, tenantId: auth.tenantId },
    },
    update: { role, isActive: true },
    create: {
      email,
      role,
      tenantId: auth.tenantId,
      isActive: true,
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
