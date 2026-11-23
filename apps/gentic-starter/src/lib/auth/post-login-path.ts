/**
 * Authenticated product shell lives at `/app` (public marketing is `/`).
 * Never send users back to `/` after login — that looks like "login bounced to homepage".
 */
export function resolvePostLoginPath(next: string | null | undefined): string {
  const raw = (next || '').trim();
  if (!raw.startsWith('/') || raw.startsWith('//')) return '/app';
  if (raw === '/' || raw === '/login' || raw.startsWith('/login?')) return '/app';
  if (raw === '/signup' || raw.startsWith('/signup')) return '/app';
  return raw;
}
