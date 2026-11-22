import fs from 'fs';
import path from 'path';
import { starterMarketingPage } from '@/cms/starter';
import type { HomepageCopy, HomepageSection } from '@/lib/marketing/homepage-types';

/** Prefer public/ on Vercel (always deployed); docs/ is the agent/source of truth. */
const HOMEPAGE_COPY_RELATIVE = [
  'public/homepage-copy.json',
  'docs/product/homepage-copy.json',
];

function normalizeSection(raw: Record<string, unknown>, index: number): HomepageSection {
  return {
    id: String(raw.id || `section-${index + 1}`),
    kind: String(raw.kind || 'solution'),
    headline: String(raw.headline || ''),
    body: String(raw.body || ''),
    ctaLabel: typeof raw.ctaLabel === 'string' ? raw.ctaLabel : undefined,
    ctaHrefHint: typeof raw.ctaHrefHint === 'string' ? raw.ctaHrefHint : undefined,
    bullets: Array.isArray(raw.bullets)
      ? raw.bullets.map((b) => String(b)).filter(Boolean)
      : undefined,
  };
}

function fromCmsFallback(): HomepageCopy {
  return {
    productName: starterMarketingPage.productName,
    releaseName: starterMarketingPage.productName,
    sections: starterMarketingPage.sections.map((section) => ({
      id: section.id,
      kind: section.kind,
      headline: section.headline,
      body: section.body,
      ctaLabel: 'ctaLabel' in section ? section.ctaLabel : undefined,
      ctaHrefHint: 'ctaHref' in section ? section.ctaHref : undefined,
    })),
  };
}

function candidateRoots(): string[] {
  const cwd = process.cwd();
  const roots = new Set<string>([cwd]);
  // Standalone / tracing layouts sometimes nest the app one level down.
  roots.add(path.join(cwd, '..'));
  roots.add(path.join(cwd, '../..'));
  return [...roots];
}

function parseHomepageFile(filePath: string): HomepageCopy | null {
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
  const nested =
    parsed.homepage && typeof parsed.homepage === 'object'
      ? (parsed.homepage as Record<string, unknown>)
      : parsed;
  const sectionsRaw = Array.isArray(nested.sections) ? nested.sections : [];
  const sections = sectionsRaw
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
    .map((row, index) => normalizeSection(row, index));
  if (!sections.length) return null;
  return {
    productName:
      typeof nested.productName === 'string'
        ? nested.productName
        : typeof nested.releaseName === 'string'
          ? nested.releaseName
          : typeof parsed.productName === 'string'
            ? parsed.productName
            : typeof parsed.releaseName === 'string'
              ? parsed.releaseName
              : starterMarketingPage.productName,
    releaseName:
      typeof nested.releaseName === 'string'
        ? nested.releaseName
        : typeof parsed.releaseName === 'string'
          ? parsed.releaseName
          : starterMarketingPage.productName,
    sections,
  };
}

/**
 * Prefer LaunchOS/Studio `homepage-copy.json` when present; otherwise CMS defaults.
 * Agents should keep approved copy in both:
 * - `docs/product/homepage-copy.json` (source of truth)
 * - `public/homepage-copy.json` (always available on Vercel)
 */
export function loadHomepageCopy(): HomepageCopy {
  for (const root of candidateRoots()) {
    for (const relative of HOMEPAGE_COPY_RELATIVE) {
      try {
        const filePath = path.join(root, relative);
        if (!fs.existsSync(filePath)) continue;
        const homepage = parseHomepageFile(filePath);
        if (homepage) return homepage;
      } catch {
        // try next candidate
      }
    }
  }
  return fromCmsFallback();
}
