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

export type AdminSessionFailureReason =
  | `supabase_not_configured`
  | `missing_bearer`
  | `invalid_token`
  | `user_not_found`;

export type ResolveAdminSessionResult =
  | { ok: true; session: AdminSession }
  | { ok: false; reason: AdminSessionFailureReason };

/**
 * Resolves operator tenant from Bearer token (same path as `/api/auth/session`).
 */
export async function resolveAdminSession(
  request: NextRequest,
): Promise<AdminSession | null> {
  const result = await resolveAdminSessionDetailed(request);
  return result.ok ? result.session : null;
}

export async function resolveAdminSessionDetailed(
  request: NextRequest,
): Promise<ResolveAdminSessionResult> {
  const supabaseConfig = resolveSupabaseServerConfig();
  if (`error` in supabaseConfig) {
    return { ok: false, reason: `supabase_not_configured` };
  }

  const authHeader =
    request.headers.get(`authorization`) ??
    request.headers.get(`Authorization`);
  if (!authHeader?.startsWith(`Bearer `)) {
    return { ok: false, reason: `missing_bearer` };
  }

  const token = authHeader.replace(`Bearer `, ``).trim();
  if (!token) {
    return { ok: false, reason: `missing_bearer` };
  }

  const supabase = createClient(supabaseConfig.url, supabaseConfig.anonKey);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user?.email) {
    return { ok: false, reason: `invalid_token` };
  }

  const email = data.user.email;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { ok: false, reason: `user_not_found` };
  }

  const { tenantId, role } = await resolveActiveTenantForEmail(email, user.id);

  return {
    ok: true,
    session: {
      userId: user.id,
      email,
      tenantId,
      role,
    },
  };
}
