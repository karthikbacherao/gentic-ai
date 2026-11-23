import { starterMarketingChrome } from '@/cms/starter';

const DEFAULT_LOGIN = starterMarketingChrome.loginHref || '/login?next=/app';

/**
 * Homepage copy from LaunchOS often uses `/signup` or bare `/login`.
 * Map those to the real auth entry so CTAs do not 404 or bounce to `/`.
 */
export function resolveMarketingAuthHref(href?: string | null): string {
  const raw = (href || '').trim();
  if (!raw) return DEFAULT_LOGIN;

  if (raw === '/' || raw === '#') return DEFAULT_LOGIN;
  if (raw === '/signup' || raw.startsWith('/signup')) return DEFAULT_LOGIN;
  if (raw === '/login') return DEFAULT_LOGIN;
  if (raw.startsWith('/login?')) {
    try {
      const url = new URL(raw, 'https://starter.local');
      const next = url.searchParams.get('next');
      if (!next || next === '/' || next === '/login' || next === '/signup') {
        return DEFAULT_LOGIN;
      }
      // Keep readable in-app paths unencoded (`/app`); encode anything else safely.
      const nextParam = /^\/[A-Za-z0-9/_-]*$/.test(next) ? next : encodeURIComponent(next);
      return `/login?next=${nextParam}`;
    } catch {
      return DEFAULT_LOGIN;
    }
  }

  // Absolute external URLs stay as-is; in-app paths that are not auth keep original.
  if (/^https?:\/\//i.test(raw)) return raw;
  return raw;
}
