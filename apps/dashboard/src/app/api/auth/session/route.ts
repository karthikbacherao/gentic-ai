import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import prisma from '@repo/database';
import { ensureGenticUserRole } from '@/lib/gentic/tenant';
import {
  MISSING_SUPABASE_MESSAGE,
  resolveSupabaseServerConfig,
} from '@/lib/supabase-server-config';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const supabaseConfig = resolveSupabaseServerConfig();
    if ('error' in supabaseConfig) {
      return NextResponse.json({ error: MISSING_SUPABASE_MESSAGE }, { status: 500 });
    }

    const supabase = createClient(supabaseConfig.url, supabaseConfig.anonKey);
    const authHeader =
      request.headers.get('authorization') || request.headers.get('Authorization');

    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing Bearer token' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '').trim();
    if (!token) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 });
    }

    const email = data.user.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'User email not found' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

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
    });
  } catch (error) {
    console.error('Session verification error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
