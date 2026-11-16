import fs from 'fs';
import path from 'path';

export type ExperimentArmCopy = {
  hero: string;
  subhead: string;
  proofBullets: string[];
  ctaLabel: string;
  waitlistFraming: string;
  surveyQuestions: [string, string, string];
  faqAeo: Array<{ q: string; a: string }>;
  seo: { title: string; description: string; ogImageHint?: string };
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
  arms: ExperimentArm[];
};

function parseBriefJson(raw: string, source: string): ExperimentBrief {
  const parsed = JSON.parse(raw) as ExperimentBrief;
  if (!parsed?.title || !Array.isArray(parsed.arms) || parsed.arms.length === 0) {
    throw new Error(`Invalid experiment brief from ${source}`);
  }
  return parsed;
}

let cachedBrief: ExperimentBrief | null = null;

export function loadExperimentBrief(): ExperimentBrief {
  if (cachedBrief) return cachedBrief;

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

  throw new Error('No experiment brief found. Set EXPERIMENT_BRIEF_JSON or add public/brief.json');
}

/** armId segment from path `/e/ICP-01A.1` → `ICP-01A.1` */
export function armIdFromPath(armPath: string): string {
  const normalized = armPath.startsWith('/') ? armPath : `/${armPath}`;
  const match = normalized.match(/^\/e\/(.+)$/);
  return match ? match[1] : normalized.replace(/^\//, '');
}

export function findArmById(brief: ExperimentBrief, armId: string): ExperimentArm | undefined {
  return brief.arms.find((arm) => armIdFromPath(arm.path) === armId);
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