import { promises as fs } from 'fs';
import path from 'path';
import type { CreateExperimentLandingRequest } from './types';

const SKIP_DIRS = new Set(['node_modules', '.next', 'dist', '.turbo', '.git']);

function monorepoRootFromStudio(): string {
  // apps/gentic-studio → repo root
  return path.resolve(process.cwd(), '../..');
}

export function mvpAppTemplateDir(root = monorepoRootFromStudio()): string {
  return path.join(root, 'packages', 'mvp-app-template');
}

export type ScaffoldFile = { path: string; content: string };

/**
 * Read mvp-app-template into a flat file list and inject brief.json + env example.
 * Used to prepare a GitHub commit payload or agent workspace (non-dry-run path).
 */
export async function materializeMvpAppTemplate(input: {
  brief: CreateExperimentLandingRequest;
  rootDir?: string;
}): Promise<{ files: ScaffoldFile[]; templateRoot: string }> {
  const templateRoot = mvpAppTemplateDir(input.rootDir);
  const files: ScaffoldFile[] = [];

  async function walk(dir: string, rel = ''): Promise<void> {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch (error) {
      throw new Error(
        `mvp-app-template missing at ${templateRoot}. Create packages/mvp-app-template first. (${String(error)})`,
      );
    }
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const abs = path.join(dir, entry.name);
      const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await walk(abs, nextRel);
        continue;
      }
      if (!entry.isFile()) continue;
      // Skip lockfiles / local env
      if (entry.name === '.env' || entry.name === '.env.local') continue;
      const content = await fs.readFile(abs, 'utf8');
      files.push({ path: nextRel, content });
    }
  }

  await walk(templateRoot);

  const briefJson = JSON.stringify(
    {
      title: input.brief.title,
      slug: input.brief.slug,
      locale: input.brief.locale || 'en',
      eventIngestUrl: input.brief.eventIngestUrl,
      ...(input.brief.productContext ? { productContext: input.brief.productContext } : {}),
      arms: input.brief.arms.map((arm) => ({
        expId: arm.expId,
        icpId: arm.icpId,
        hypId: arm.hypId,
        path: arm.path,
        utmCampaign: arm.utmCampaign,
        copy: {
          hero: arm.copy.hero,
          subhead: arm.copy.subhead,
          proofBullets: arm.copy.proofBullets,
          ctaLabel: arm.copy.ctaLabel,
          waitlistFraming: arm.copy.waitlistFraming,
          surveyQuestions: arm.copy.surveyQuestions,
          faqAeo: arm.copy.faqAeo,
          seo: arm.copy.seo,
          ...(arm.copy.sections?.length ? { sections: arm.copy.sections } : {}),
        },
      })),
    },
    null,
    2,
  );

  files.push({ path: 'public/brief.json', content: `${briefJson}\n` });
  files.push({
    path: '.env.example',
    content: [
      'EVENT_INGEST_URL=',
      'EXPERIMENT_INGEST_TOKEN=',
      'EXPERIMENT_BRIEF_JSON=',
      '',
    ].join('\n'),
  });

  return { files, templateRoot };
}

export function summarizeScaffold(files: ScaffoldFile[]): {
  fileCount: number;
  hasBrief: boolean;
  hasArmRoute: boolean;
} {
  return {
    fileCount: files.length,
    hasBrief: files.some((f) => f.path === 'public/brief.json'),
    hasArmRoute: files.some((f) => f.path.includes('e/[armId]') || f.path.includes('e/[armId]/page')),
  };
}
