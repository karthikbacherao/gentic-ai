import type { NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import prisma from '@repo/database';
import { ensureGenticUserRole } from '@/lib/gentic/tenant';
import { assertGenticDashboardUser } from '@/lib/gentic/tenant-registry';
import { resolveSupabaseServerConfig } from '@/lib/supabase-server-config';

export type GenticAdminSession = {
  userId: string;
  email: string;
  tenantId: string;
  role: string;
};

/**
 * Resolves Gentic operator session from Bearer token.
 * Always scopes to `tenantId = gentic-{userId}` — no client tenant override.
 */
export async function resolveGenticAdminSession(
  request: NextRequest,
): Promise<GenticAdminSession | null> {
  const supabaseConfig = resolveSupabaseServerConfig();
  if ('error' in supabaseConfig) {
    return null;
  }

  const authHeader =
    request.headers.get('authorization') ?? request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.replace('Bearer ', '').trim();
  if (!token) {
    return null;
  }

  const supabase = createClient(supabaseConfig.url, supabaseConfig.anonKey);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user?.email) {
    return null;
  }

  const email = data.user.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return null;
  }

  const { tenantId, role } = await ensureGenticUserRole(email, user.id);

  try {
    await assertGenticDashboardUser(user.id, email);
  } catch {
    return null;
  }

  return {
    userId: user.id,
    email,
    tenantId,
    role,
  };
}
