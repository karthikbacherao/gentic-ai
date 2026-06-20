import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { resolveSupabaseServerConfig } from '@/lib/supabase-server-config';

export function resolveSupabaseServiceRoleKey(): string | null {
  return (
    process.env.SUPABASE_SERVICE_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    null
  );
}

export function createSupabaseAdminClient(): SupabaseClient | null {
  const config = resolveSupabaseServerConfig();
  if ('error' in config) {
    return null;
  }

  const serviceKey = resolveSupabaseServiceRoleKey();
  if (!serviceKey) {
    return null;
  }

  return createClient(config.url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function isAlreadyRegisteredError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('already registered') ||
    lower.includes('already been registered') ||
    lower.includes('already exists') ||
    lower.includes('user already')
  );
}

export async function findAuthUserIdByEmail(
  admin: SupabaseClient,
  email: string,
): Promise<string | null> {
  const normalized = email.trim().toLowerCase();

  for (let page = 1; page <= 10; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data?.users?.length) {
      break;
    }

    const users = data.users as User[];
    const match = users.find((user) => user.email?.trim().toLowerCase() === normalized);
    if (match?.id) {
      return match.id;
    }

    if (users.length < 200) {
      break;
    }
  }

  return null;
}

export async function ensureConfirmedAuthUser(
  admin: SupabaseClient,
  email: string,
  password: string,
  name?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const create = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: name ? { name: name.trim() } : undefined,
  });

  if (!create.error) {
    return { ok: true };
  }

  if (!isAlreadyRegisteredError(create.error.message)) {
    return { ok: false, error: create.error.message };
  }

  const userId = await findAuthUserIdByEmail(admin, email);
  if (!userId) {
    return { ok: false, error: create.error.message };
  }

  const update = await admin.auth.admin.updateUserById(userId, {
    email_confirm: true,
    password,
    ...(name ? { user_metadata: { name: name.trim() } } : {}),
  });

  if (update.error) {
    return { ok: false, error: update.error.message };
  }

  return { ok: true };
}
