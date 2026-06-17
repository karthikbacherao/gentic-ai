import { NextRequest, NextResponse } from 'next/server';
import { loadDefaultSkillsRegistry } from '@repo/lib/gentic/registry';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const loaded = loadDefaultSkillsRegistry();
  if (!loaded.ok) {
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to load skills registry',
        details: loaded.ok === false ? loaded.errors : undefined,
      },
      { status: 500 },
    );
  }

  const skills = loaded.value.list().map((skill) => ({
    skillId: skill.skillId,
    name: skill.name ?? skill.skillId,
    description: skill.description ?? null,
    hasTool: Boolean(skill.tool),
  }));

  skills.sort((a, b) => a.name.localeCompare(b.name));

  return NextResponse.json({ success: true, skills });
}
