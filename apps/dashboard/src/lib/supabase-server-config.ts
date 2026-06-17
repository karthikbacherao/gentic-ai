export type SupabaseServerConfig = {
  url: string;
  anonKey: string;
};

const MISSING_SUPABASE_MESSAGE = `Supabase env vars are not configured`;

/** Server-side Supabase config (Cloud Run may set SUPABASE_* without NEXT_PUBLIC_*). */
export function resolveSupabaseServerConfig():
  | SupabaseServerConfig
  | { error: typeof MISSING_SUPABASE_MESSAGE } {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.SUPABASE_URL?.trim() ||
    '';
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim() ||
    '';

  if (!url || !anonKey) {
    return { error: MISSING_SUPABASE_MESSAGE };
  }

  return { url, anonKey };
}

export { MISSING_SUPABASE_MESSAGE };
