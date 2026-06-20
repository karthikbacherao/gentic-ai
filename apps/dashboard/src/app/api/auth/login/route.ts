import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { GENTIC_APP_PRODUCT } from '@/lib/gentic/constants';
import { authenticateWithSupabase } from '@/lib/gentic/supabase-auth';
import { ensureGenticAppProductOnCreate, ensureGenticUserRole } from '@/lib/gentic/tenant';
import { MISSING_SUPABASE_MESSAGE, resolveSupabaseServerConfig } from '@/lib/supabase-server-config';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const supabaseConfig = resolveSupabaseServerConfig();
    if ('error' in supabaseConfig) {
      return NextResponse.json({ error: MISSING_SUPABASE_MESSAGE }, { status: 500 });
    }

    const { email: rawEmail, password, name } = await request.json();
    const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 },
      );
    }

    const authResult = await authenticateWithSupabase({
      email,
      password,
      name: typeof name === 'string' && name.trim() ? name.trim() : undefined,
    });

    if (authResult.ok === false) {
      return NextResponse.json({ error: authResult.error }, { status: 401 });
    }

    const displayName =
      typeof name === 'string' && name.trim()
        ? name.trim()
        : typeof authResult.user.user_metadata?.name === 'string'
          ? authResult.user.user_metadata.name.trim()
          : 'User';

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        ...(typeof name === 'string' && name.trim() ? { name: name.trim() } : {}),
        isActive: true,
      },
      create: {
        email,
        name: displayName,
        isActive: true,
        appProduct: GENTIC_APP_PRODUCT,
      },
    });

    await ensureGenticAppProductOnCreate(user.id);
    const { tenantId, role } = await ensureGenticUserRole(email, user.id);

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        tenantId,
        role,
      },
      session: authResult.session,
    });
  } catch (error) {
    console.error('Auth error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
