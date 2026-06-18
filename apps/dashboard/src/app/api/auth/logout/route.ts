import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  MISSING_SUPABASE_MESSAGE,
  resolveSupabaseServerConfig,
} from '@/lib/supabase-server-config';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(_request: NextRequest) {
  try {
    const supabaseConfig = resolveSupabaseServerConfig();
    if ('error' in supabaseConfig) {
      return NextResponse.json({ error: MISSING_SUPABASE_MESSAGE }, { status: 500 });
    }

    const supabase = createClient(supabaseConfig.url, supabaseConfig.anonKey);
    const { error } = await supabase.auth.signOut();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
