import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import prisma from '@repo/database';
import { resolveActiveTenantForEmail } from '@/lib/admin/tenant-context';
import {
  MISSING_SUPABASE_MESSAGE,
  resolveSupabaseServerConfig,
} from '@/lib/supabase-server-config';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const supabaseConfig = resolveSupabaseServerConfig();
    if (`error` in supabaseConfig) {
      return NextResponse.json(
        { error: MISSING_SUPABASE_MESSAGE },
        { status: 500 },
      );
    }

    const supabase = createClient(supabaseConfig.url, supabaseConfig.anonKey);

    const { email, password, name } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // For signup, create user in Supabase
    if (name) {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
          },
        },
      });

      if (authError) {
        return NextResponse.json(
          { error: authError.message },
          { status: 400 }
        );
      }

      if (authData.user) {
        // Create user in our database
        const user = await prisma.user.upsert({
          where: { email },
          update: { name },
          create: {
            email,
            name,
            isActive: true,
          },
        });

        // Create unique tenantId for this user
        const tenantId = `askable-${user.id}`;
        
        // Create RBAC entry with user-specific tenantId
        await prisma.askbUserRole.upsert({
          where: { email_tenantId: { email, tenantId } },
          update: { isActive: true },
          create: {
            email,
            role: 'admin', // User is admin of their own tenant
            tenantId,
            isActive: true,
          },
        });

        return NextResponse.json({
          success: true,
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            tenantId,
            role: 'admin',
          },
          session: authData.session,
        });
      }
    } else {
      // For login, authenticate with Supabase
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        return NextResponse.json(
          { error: authError.message },
          { status: 401 }
        );
      }

      if (authData.user) {
        // Get user from our database
        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user) {
          return NextResponse.json(
            { error: 'User not found' },
            { status: 404 }
          );
        }

        const { tenantId, role } = await resolveActiveTenantForEmail(email, user.id);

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
    }

    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 401 }
    );
  } catch (error) {
    console.error('Auth error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
