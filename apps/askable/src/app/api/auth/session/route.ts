import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import prisma from '@repo/database';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // Supabase client is created per-request so `next build` doesn't crash
    // when NEXT_PUBLIC_* env vars are not injected until runtime.
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: 'Supabase env vars are not configured' },
        { status: 500 },
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Session endpoint called');
    const authHeader = request.headers.get('authorization') || request.headers.get('Authorization');
    console.log('Auth header received:', authHeader ? `${authHeader.substring(0, 20)}...` : 'none');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('No valid auth header found');
      return NextResponse.json({ error: 'Missing Bearer token' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '').trim();
    if (!token) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    console.log('Calling Supabase auth.getUser with token:', token.substring(0, 20) + '...');
    const { data, error } = await supabase.auth.getUser(token);
    console.log('Supabase auth response:', { hasData: !!data, hasUser: !!data?.user, error });
    
    if (error || !data?.user) {
      console.log('Supabase auth error:', error);
      return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 });
    }

    const email = data.user.email as string | null;
    if (!email) {
      return NextResponse.json({ error: 'User email not found' }, { status: 401 });
    }

    // Find our application user
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Resolve most recent active role/tenant
    const userRole = await prisma.askbUserRole.findFirst({
      where: { email, isActive: true },
      orderBy: { createdAt: 'desc' },
    });

    // If none exists, default to per-user tenant with admin role
    const tenantId = userRole?.tenantId ?? `askable-${user.id}`;
    const role = userRole?.role ?? 'admin';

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
  } catch (err) {
    console.error('Session error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/*
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import prisma from '@repo/database';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'No authorization token provided' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Get user from our database
    const dbUser = await prisma.user.findUnique({
      where: { email: user.email! },
    });

    if (!dbUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Get user's role and tenantId
    let userRole = await prisma.askbUserRole.findFirst({
      where: { 
        email: user.email!,
        isActive: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // If user doesn't have a tenantId, create one
    if (!userRole) {
      const tenantId = `askable-${dbUser.id}`;
      userRole = await prisma.askbUserRole.create({
        data: {
          email: user.email!,
          role: 'admin', // User is admin of their own tenant
          tenantId,
          isActive: true,
        },
      });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        tenantId: userRole.tenantId,
        role: userRole.role,
      },
    });
  } catch (error) {
    console.error('Session verification error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
*/