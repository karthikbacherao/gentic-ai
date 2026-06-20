import { createClient, type Session, type User as SupabaseUser } from '@supabase/supabase-js';
import {
  createSupabaseAdminClient,
  ensureConfirmedAuthUser,
  findAuthUserIdByEmail,
} from '@/lib/supabase-admin';
import { resolveSupabaseServerConfig } from '@/lib/supabase-server-config';

export type SupabaseAuthResult =
  | { ok: true; user: SupabaseUser; session: Session }
  | { ok: false; error: string };

function createAnonClient() {
  const config = resolveSupabaseServerConfig();
  if ('error' in config) {
    return { error: config.error as string };
  }

  return {
    client: createClient(config.url, config.anonKey),
  };
}

async function signInWithPassword(
  email: string,
  password: string,
): Promise<SupabaseAuthResult> {
  const anonResult = createAnonClient();
  if ('error' in anonResult) {
    return { ok: false, error: anonResult.error };
  }

  const { data, error } = await anonResult.client.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user || !data.session) {
    return { ok: false, error: error?.message ?? 'Authentication failed' };
  }

  return { ok: true, user: data.user, session: data.session };
}

async function recoverSignInWithAdmin(
  email: string,
  password: string,
  name?: string,
): Promise<SupabaseAuthResult> {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return { ok: false, error: 'Invalid login credentials' };
  }

  const ensured = await ensureConfirmedAuthUser(admin, email, password, name);
  if (ensured.ok === false) {
    return { ok: false, error: ensured.error };
  }

  return signInWithPassword(email, password);
}

export async function authenticateWithSupabase(input: {
  email: string;
  password: string;
  name?: string;
}): Promise<SupabaseAuthResult> {
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  const name = typeof input.name === 'string' ? input.name.trim() : undefined;

  if (name) {
    const admin = createSupabaseAdminClient();
    if (admin) {
      const ensured = await ensureConfirmedAuthUser(admin, email, password, name);
      if (ensured.ok === false) {
        return { ok: false, error: ensured.error };
      }

      const signedIn = await signInWithPassword(email, password);
      if (signedIn.ok === true) {
        return signedIn;
      }

      return { ok: false as const, error: signedIn.error };
    }

    const anonResult = createAnonClient();
    if ('error' in anonResult) {
      return { ok: false, error: anonResult.error };
    }

    const { data, error } = await anonResult.client.auth.signUp({
      email,
      password,
      options: {
        data: { name },
      },
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    if (!data.user) {
      return { ok: false, error: 'Authentication failed' };
    }

    if (data.session) {
      return { ok: true, user: data.user, session: data.session };
    }

    const recovered = await recoverSignInWithAdmin(email, password, name);
    if (recovered.ok) {
      return recovered;
    }

    return {
      ok: false,
      error:
        'Check your email to confirm your account, then sign in. If this persists, contact your administrator.',
    };
  }

  const signedIn = await signInWithPassword(email, password);
  if (signedIn.ok) {
    return signedIn;
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return signedIn;
  }

  const userId = await findAuthUserIdByEmail(admin, email);
  if (!userId) {
    return signedIn;
  }

  const { data: existingUser, error: lookupError } = await admin.auth.admin.getUserById(userId);
  if (lookupError || !existingUser.user) {
    return signedIn;
  }

  if (existingUser.user.email_confirmed_at) {
    return signedIn;
  }

  const update = await admin.auth.admin.updateUserById(userId, {
    email_confirm: true,
    password,
  });

  if (update.error) {
    return signedIn;
  }

  return signInWithPassword(email, password);
}
