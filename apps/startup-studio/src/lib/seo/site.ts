/** Canonical public origin for LaunchOS organic + agent discovery. */
export const LAUNCHOS_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://launchos.gentic.in';

export const LAUNCHOS_SITE_NAME = 'LaunchOS by Gentic AI';
export const LAUNCHOS_COMPANY = 'Gentic AI';
export const LAUNCHOS_CONTACT_EMAIL = 'karthik.bacherao@gentic.in';
export const LAUNCHOS_TWITTER = '@GenticAI';

export const AGENT_DISCOVERY_PATHS = {
  home: '/',
  llmsTxt: '/llms.txt',
  llmsFullTxt: '/llms-full.txt',
  robots: '/robots.txt',
  sitemap: '/sitemap.xml',
  agentAllowlist: '/.well-known/agent-allowlist',
} as const;

export function absoluteUrl(path = '/'): string {
  if (path.startsWith('http')) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${LAUNCHOS_SITE_URL}${normalized}`;
}
