import path from 'path';
import { describe, expect, it } from 'vitest';
import { createExperimentLandingSchema } from '@/lib/experiments-landing/schemas';
import { buildExperimentLandingPrompt } from '@/lib/experiments-landing/prompt-pack';
import {
  materializeMvpAppTemplate,
  summarizeScaffold,
} from '@/lib/experiments-landing/scaffold-from-template';
import {
  createExperimentLanding,
  publishExperimentLanding,
  buildExperimentLanding,
  getExperimentLanding,
} from '@/lib/experiments-landing/service';
import type { CreateExperimentLandingRequest } from '@/lib/experiments-landing/types';
import { resetExperimentLandingStore } from '@/lib/experiments-landing/store';

const brief: CreateExperimentLandingRequest = {
  tenantId: 'startup-studio',
  founderUserId: 'u1',
  launchOsProjectId: 'los_1',
  slug: 'demo-landing',
  title: 'Demo painted door',
  eventIngestUrl: 'http://localhost:3040/api/pretotyping/events',
  ingestToken: 'it_test_token_12345678',
  productContext: {
    productName: 'OpsPilot',
    oneLiner: 'Cut busywork for operators',
    problem: 'Manual status chasing',
    audience: 'Ops leads',
    industry: 'B2B ops',
    valueProps: ['Observable spend', 'Concierge follow-up'],
    differentiation: 'Painted-door beta waitlist',
  },
  arms: [
    {
      expId: 'EXP-01A.1',
      icpId: 'ICP-01A.1',
      hypId: 'HYP-01A.1',
      path: '/e/ICP-01A.1',
      utmCampaign: 'exp-ICP-01A.1',
      copy: {
        hero: 'Validate demand first',
        subhead: 'Beta Waitlist for operators',
        proofBullets: ['Observable spend', 'Concierge follow-up'],
        ctaLabel: 'Join the Beta Waitlist',
        waitlistFraming: 'Beta Waitlist / Concierge — painted door test.',
        surveyQuestions: ['Q1?', 'Q2?', 'Q3?'],
        faqAeo: [{ q: 'Is it live?', a: 'Not yet — demand test only.' }],
        seo: { title: 'Demo waitlist', description: 'Painted door demo' },
        sections: [
          { key: 'hero', title: 'Validate demand first', body: 'Beta Waitlist for operators' },
          { key: 'problem', title: 'The problem', body: 'Manual status chasing' },
          { key: 'solution', title: 'Approach', bullets: ['Observable spend'] },
          { key: 'waitlist', title: 'Join the Beta Waitlist' },
          { key: 'faq', title: 'FAQ' },
        ],
      },
    },
  ],
};

describe('experiments-landing scaffold + prompt', () => {
  it('accepts productContext and sections in create schema', () => {
    const parsed = createExperimentLandingSchema.safeParse(brief);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.productContext?.productName).toBe('OpsPilot');
    expect(parsed.data.arms[0].copy.sections).toHaveLength(5);
  });

  it('materializes mvp-app-template with MUI providers, theme, and brief context', async () => {
    const root = path.resolve(__dirname, '../../../../../');
    const { files, templateRoot } = await materializeMvpAppTemplate({
      brief,
      rootDir: root,
    });
    expect(templateRoot).toContain('mvp-app-template');
    const summary = summarizeScaffold(files);
    expect(summary.fileCount).toBeGreaterThan(5);
    expect(summary.hasBrief).toBe(true);
    expect(summary.hasArmRoute).toBe(true);

    const packageJson = files.find((f) => f.path === 'package.json');
    expect(packageJson?.content).toContain('@mui/material');
    expect(packageJson?.content).toContain('@mui/material-nextjs');

    expect(files.some((f) => f.path === 'src/components/AppProviders.tsx')).toBe(true);
    expect(files.some((f) => f.path === 'src/theme/theme.ts')).toBe(true);
    expect(files.some((f) => f.path === 'src/lib/sections.ts')).toBe(true);
    expect(files.some((f) => f.path === 'src/lib/events.ts')).toBe(true);

    const providers = files.find((f) => f.path === 'src/components/AppProviders.tsx');
    expect(providers?.content).toContain('AppRouterCacheProvider');
    expect(providers?.content).toContain('enableCssLayer');

    const theme = files.find((f) => f.path === 'src/theme/theme.ts');
    expect(theme?.content).toContain('disableRipple');
    expect(theme?.content).toMatch(/shadows:\s*Array\(25\)\.fill\('none'\)/);

    const briefFile = files.find((f) => f.path === 'public/brief.json');
    const parsed = JSON.parse(briefFile!.content) as {
      productContext?: { productName?: string };
      arms: Array<{ copy?: { hero?: string; sections?: unknown[] }; hero?: string }>;
    };
    expect(parsed.arms[0]?.copy?.hero).toContain('Validate demand first');
    expect(parsed.arms[0]?.hero).toBeUndefined();
    expect(parsed.productContext?.productName).toBe('OpsPilot');
    expect(parsed.arms[0]?.copy?.sections).toHaveLength(5);
  });

  it('builds an agent prompt with new landing instructions', () => {
    const prompt = buildExperimentLandingPrompt({ brief });
    expect(prompt).toContain('page_view');
    expect(prompt).toContain(brief.eventIngestUrl);
    expect(prompt).toContain('/e/ICP-01A.1');
    expect(prompt).toContain('Beta Waitlist');
    expect(prompt).toContain('npm run build');
    expect(prompt).toContain('AppRouterCacheProvider');
    expect(prompt).toContain('@mui/material');
    expect(prompt).toContain('3–5 sections');
    expect(prompt).toContain('OpsPilot');
    expect(prompt).toContain('visible');
    expect(prompt).toContain('InputLabel');
    expect(prompt).toContain('copy.sections');
    expect(prompt).toContain('AEO FAQ');
    expect(prompt).toContain('robots.txt');
    expect(prompt).toContain('sitemap');
  });

  it('dry-run create → build → publish returns ready appUrl', async () => {
    process.env.STUDIO_EXPERIMENT_LANDING_DRY_RUN = '1';
    process.env.STUDIO_FORCE_MEMORY = '1';
    resetExperimentLandingStore();
    const slug = `demo-landing-${Date.now()}`;
    const created = await createExperimentLanding({ ...brief, slug });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const built = await buildExperimentLanding(created.landing.id);
    expect(built.ok).toBe(true);
    if (!built.ok) return;

    const published = await publishExperimentLanding(created.landing.id);
    expect(published.ok).toBe(true);
    if (!published.ok) return;
    expect(published.landing.status).toBe('ready');
    expect(published.landing.appUrl).toBeTruthy();

    const fetched = await getExperimentLanding(created.landing.id);
    expect(fetched.ok).toBe(true);
    if (!fetched.ok) return;
    expect(fetched.landing.status).toBe('ready');
  });
});
