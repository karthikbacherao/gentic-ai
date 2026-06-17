import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import prisma from '@repo/database';
import { GENTIC_APP_PRODUCT } from '@/lib/gentic/constants';
import { ensureGenticAppProductOnCreate, ensureGenticUserRole } from '@/lib/gentic/tenant';
import {
  MISSING_SUPABASE_MESSAGE,
  resolveSupabaseServerConfig,
} from '@/lib/supabase-server-config';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const supabaseConfig = resolveSupabaseServerConfig();
    if ('error' in supabaseConfig) {
      return NextResponse.json({ error: MISSING_SUPABASE_MESSAGE }, { status: 500 });
    }

    const supabase = createClient(supabaseConfig.url, supabaseConfig.anonKey);
    const { email: rawEmail, password, name } = await request.json();
    const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 },
      );
    }

    if (name) {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: typeof name === 'string' ? name.trim() : name,
          },
        },
      });

      if (authError) {
        return NextResponse.json({ error: authError.message }, { status: 400 });
      }

      if (!authData.user) {
        return NextResponse.json({ error: 'Authentication failed' }, { status: 401 });
      }

      const user = await prisma.user.upsert({
        where: { email },
        update: {
          name: typeof name === 'string' ? name.trim() : undefined,
        },
        create: {
          email,
          name: typeof name === 'string' ? name.trim() : 'User',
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
        session: authData.session,
      });
    }

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 401 });
    }

    if (!authData.user) {
      return NextResponse.json({ error: 'Authentication failed' }, { status: 401 });
    }

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        isActive: true,
      },
      create: {
        email,
        name:
          typeof authData.user.user_metadata?.name === 'string'
            ? authData.user.user_metadata.name.trim()
            : 'User',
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
      session: authData.session,
    });
  } catch (error) {
    console.error('Auth error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
