import { describe, expect, it } from 'vitest';
import { resolvePostLoginPath } from '@/lib/auth/post-login-path';
import { resolveMarketingAuthHref } from '@/lib/marketing/auth-href';

describe('resolvePostLoginPath', () => {
  it('defaults to /app and rejects marketing/login loops', () => {
    expect(resolvePostLoginPath(null)).toBe('/app');
    expect(resolvePostLoginPath('/')).toBe('/app');
    expect(resolvePostLoginPath('/login')).toBe('/app');
    expect(resolvePostLoginPath('/login?next=/')).toBe('/app');
    expect(resolvePostLoginPath('/signup')).toBe('/app');
    expect(resolvePostLoginPath('/app')).toBe('/app');
    expect(resolvePostLoginPath('/app/items')).toBe('/app/items');
  });

  it('rejects open redirects', () => {
    expect(resolvePostLoginPath('https://evil.example')).toBe('/app');
    expect(resolvePostLoginPath('//evil.example')).toBe('/app');
  });
});

describe('resolveMarketingAuthHref', () => {
  it('maps LaunchOS signup / bare login CTAs to /login?next=/app', () => {
    expect(resolveMarketingAuthHref('/signup')).toBe('/login?next=/app');
    expect(resolveMarketingAuthHref('/login')).toBe('/login?next=/app');
    expect(resolveMarketingAuthHref('/')).toBe('/login?next=/app');
    expect(resolveMarketingAuthHref('/login?next=/')).toBe('/login?next=/app');
    expect(resolveMarketingAuthHref('/login?next=/app')).toBe('/login?next=/app');
  });

  it('preserves external links', () => {
    expect(resolveMarketingAuthHref('https://cal.example/demo')).toBe('https://cal.example/demo');
  });
});
