import fs from 'fs';
import path from 'path';

export type LandingSection = {
  key: string;
  title: string;
  body?: string;
  bullets?: string[];
};

export type ProductContext = {
  productName?: string;
  oneLiner?: string;
  problem?: string;
  audience?: string;
  industry?: string;
  valueProps?: string[];
  differentiation?: string;
};

export type ExperimentArmCopy = {
  hero: string;
  subhead: string;
  proofBullets: string[];
  ctaLabel: string;
  waitlistFraming: string;
  surveyQuestions: [string, string, string];
  faqAeo: Array<{ q: string; a: string }>;
  seo: { title: string; description: string; ogImageHint?: string };
  sections?: LandingSection[];
};

export type ExperimentArm = {
  expId: string;
  icpId: string;
  hypId: string;
  path: string;
  utmCampaign: string;
  copy: ExperimentArmCopy;
};

export type ExperimentBrief = {
  title: string;
  slug?: string;
  locale?: string;
  eventIngestUrl?: string;
  productContext?: ProductContext;
  arms: ExperimentArm[];
};

const FALLBACK_BRIEF: ExperimentBrief = {
  title: 'Beta Waitlist',
  locale: 'en',
  arms: [
    {
      expId: 'EXP-FALLBACK',
      icpId: 'ICP-FALLBACK',
      hypId: 'HYP-FALLBACK',
      path: '/e/fallback',
      utmCampaign: 'exp-fallback',
      copy: {
        hero: 'Join the Beta Waitlist',
        subhead: 'Painted-door demand test — no full product yet.',
        proofBullets: ['Concierge follow-up', 'Demand validation first'],
        ctaLabel: 'Join the Beta Waitlist',
        waitlistFraming: 'Beta Waitlist / Concierge disclosure.',
        surveyQuestions: ['What is your top pain?', 'How urgent is this?', 'Open to a concierge call?'],
        faqAeo: [
          { q: 'Is the product live?', a: 'Not yet — this page measures demand only.' },
        ],
        seo: {
          title: 'Beta Waitlist',
          description: 'Painted-door demand test.',
        },
      },
    },
  ],
};

function isArmCopy(value: unknown): value is ExperimentArmCopy {
  if (!value || typeof value !== 'object') return false;
  const copy = value as Partial<ExperimentArmCopy>;
  return typeof copy.hero === 'string' && copy.hero.trim().length > 0;
}

/** Accept nested `copy` (canonical) or flat arm fields from older scaffolds. */
function normalizeArm(raw: Record<string, unknown>): ExperimentArm {
  const armPath = typeof raw.path === 'string' ? raw.path : '/e/unknown';
  const copyRaw = raw.copy;
  const flatHero = String(raw.hero || '');
  const copy: ExperimentArmCopy = isArmCopy(copyRaw)
    ? {
        ...(copyRaw as ExperimentArmCopy),
        seo: (copyRaw as ExperimentArmCopy).seo || {
          title: (copyRaw as ExperimentArmCopy).hero,
          description: (copyRaw as ExperimentArmCopy).subhead || '',
        },
        sections: Array.isArray((copyRaw as ExperimentArmCopy).sections)
          ? (copyRaw as ExperimentArmCopy).sections
          : undefined,
      }
    : {
        hero: flatHero || 'Join the Beta Waitlist',
        subhead: String(raw.subhead || 'Painted-door demand test.'),
        proofBullets: Array.isArray(raw.proofBullets) ? (raw.proofBullets as string[]) : [],
        ctaLabel: String(raw.ctaLabel || 'Join the Beta Waitlist'),
        waitlistFraming: String(raw.waitlistFraming || 'Beta Waitlist / Concierge.'),
        surveyQuestions: Array.isArray(raw.surveyQuestions)
          ? (raw.surveyQuestions as [string, string, string])
          : ['', '', ''],
        faqAeo: Array.isArray(raw.faqAeo) ? (raw.faqAeo as Array<{ q: string; a: string }>) : [],
        seo:
          (raw.seo as ExperimentArmCopy['seo']) || {
            title: flatHero || 'Beta Waitlist',
            description: String(raw.subhead || ''),
          },
      };

  return {
    expId: String(raw.expId || ''),
    icpId: String(raw.icpId || ''),
    hypId: String(raw.hypId || ''),
    path: armPath.startsWith('/') ? armPath : `/${armPath}`,
    utmCampaign: String(raw.utmCampaign || ''),
    copy,
  };
}

function parseBriefJson(raw: string, source: string): ExperimentBrief {
  const parsed = JSON.parse(raw) as {
    title?: string;
    slug?: string;
    locale?: string;
    eventIngestUrl?: string;
    productContext?: ProductContext;
    arms?: unknown[];
  };
  if (!parsed?.title || !Array.isArray(parsed.arms) || parsed.arms.length === 0) {
    throw new Error(`Invalid experiment brief from ${source}`);
  }
  return {
    title: parsed.title,
    slug: parsed.slug,
    locale: parsed.locale,
    eventIngestUrl: parsed.eventIngestUrl,
    productContext: parsed.productContext,
    arms: parsed.arms.map((arm, idx) => {
      if (!arm || typeof arm !== 'object') {
        throw new Error(`Invalid experiment arm at index ${idx} from ${source}`);
      }
      return normalizeArm(arm as Record<string, unknown>);
    }),
  };
}

let cachedBrief: ExperimentBrief | null = null;

/** Never throws — returns fallback brief so layout / not-found can prerender. */
export function loadExperimentBrief(): ExperimentBrief {
  if (cachedBrief) return cachedBrief;

  try {
    const fromEnv = process.env.EXPERIMENT_BRIEF_JSON?.trim();
    if (fromEnv) {
      cachedBrief = parseBriefJson(fromEnv, 'EXPERIMENT_BRIEF_JSON');
      return cachedBrief;
    }

    const briefPath = path.join(process.cwd(), 'public', 'brief.json');
    if (fs.existsSync(briefPath)) {
      cachedBrief = parseBriefJson(fs.readFileSync(briefPath, 'utf8'), 'public/brief.json');
      return cachedBrief;
    }

    const examplePath = path.join(process.cwd(), 'public', 'brief.example.json');
    if (fs.existsSync(examplePath)) {
      cachedBrief = parseBriefJson(fs.readFileSync(examplePath, 'utf8'), 'public/brief.example.json');
      return cachedBrief;
    }
  } catch (error) {
    console.error('Failed to load experiment brief; using fallback', error);
  }

  cachedBrief = FALLBACK_BRIEF;
  return cachedBrief;
}

/** armId segment from path `/e/ICP-01A.1` → `ICP-01A.1` */
export function armIdFromPath(armPath: string): string {
  const normalized = armPath.startsWith('/') ? armPath : `/${armPath}`;
  const match = normalized.match(/^\/e\/(.+)$/);
  return match ? match[1] : normalized.replace(/^\//, '');
}

export function findArmById(brief: ExperimentBrief, armId: string): ExperimentArm | undefined {
  const decoded = decodeURIComponent(armId);
  return brief.arms.find((arm) => armIdFromPath(arm.path) === decoded);
}

export function getEventIngestConfig(brief: ExperimentBrief): {
  url: string;
  token: string;
} {
  const url =
    process.env.EVENT_INGEST_URL?.trim() ||
    process.env.NEXT_PUBLIC_EVENT_INGEST_URL?.trim() ||
    brief.eventIngestUrl?.trim() ||
    '';
  const token =
    process.env.EXPERIMENT_INGEST_TOKEN?.trim() ||
    process.env.NEXT_PUBLIC_EXPERIMENT_INGEST_TOKEN?.trim() ||
    '';
  return { url, token };
}

export function getSiteBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.VERCEL_URL?.trim() ||
    'http://localhost:3040'
  ).replace(/\/$/, '');
}
