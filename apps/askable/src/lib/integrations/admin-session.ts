import { createClient } from '@supabase/supabase-js';
import type { NextRequest } from 'next/server';
import prisma from '@repo/database';
import { resolveActiveTenantForEmail } from '@/lib/admin/tenant-context';
import { resolveSupabaseServerConfig } from '@/lib/supabase-server-config';

export type AdminSession = {
  userId: string;
  email: string;
  tenantId: string;
  role: string;
};

/**
 * Resolves operator tenant from Bearer token (same path as `/api/auth/session`).
 */
export async function resolveAdminSession(
  request: NextRequest,
): Promise<AdminSession | null> {

  const supabaseConfig = resolveSupabaseServerConfig();
  if (`error` in supabaseConfig) {
    return null;
  }

  const authHeader =
    request.headers.get(`authorization`) ??
    request.headers.get(`Authorization`);
  if (!authHeader?.startsWith(`Bearer `)) {
    return null;
  }

  const token = authHeader.replace(`Bearer `, ``).trim();
  if (!token) {
    return null;
  }

  const supabase = createClient(supabaseConfig.url, supabaseConfig.anonKey);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user?.email) {
    return null;
  }

  const email = data.user.email;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return null;
  }

  const { tenantId, role } = await resolveActiveTenantForEmail(email, user.id);

  return {
    userId: user.id,
    email,
    tenantId,
    role,
  };

}
