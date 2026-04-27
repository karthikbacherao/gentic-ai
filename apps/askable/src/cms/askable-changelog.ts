export type AskableChangelogEntry = {
  id: string;
  date: string;
  title: string;
  summary: string;
  href: string;
};

export const askableChangelogMeta = {
  title: 'Askable Product Changelog',
  subtitle:
    'Track major launches and SEO-oriented platform updates from Askable by Gentic AI.',
} as const;

export const askableChangelogEntries: AskableChangelogEntry[] = [
  {
    id: '2026-04-27-geo',
    date: '2026-04-27',
    title: 'GEO and AEO baseline rollout',
    summary:
      'Added llms.txt and llms-full.txt routes with public marketing context and improved machine-readable discovery coverage.',
    href: '/llms-full.txt',
  },
  {
    id: '2026-04-27-localization',
    date: '2026-04-27',
    title: 'Localization landing pages for Hindi, Marathi, and Tamil',
    summary:
      'Published /hi, /mr, and /ta pages with metadata alternates and cross-language linking for better regional discoverability.',
    href: '/hi',
  },
  {
    id: '2026-04-27-content-hub',
    date: '2026-04-27',
    title: 'Voice AI Knowledge Center launched',
    summary:
      'Added /blog with server-side feed retrieval from gentic.in and integrated it into sitemap for recrawl and index freshness.',
    href: '/blog',
  },
] as const;

