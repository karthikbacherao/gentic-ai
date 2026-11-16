import path from 'path';
import { describe, expect, it } from 'vitest';
import { buildExperimentLandingPrompt } from '@/lib/experiments-landing/prompt-pack';
import {
  materializeMvpAppTemplate,
  summarizeScaffold,
} from '@/lib/experiments-landing/scaffold-from-template';
import { createExperimentLanding, publishExperimentLanding, buildExperimentLanding } from '@/lib/experiments-landing/service';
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
      },
    },
  ],
};

describe('experiments-landing scaffold + prompt', () => {
  it('materializes mvp-app-template with injected brief.json', async () => {
    const root = path.resolve(__dirname, '../../../../../');
    const { files, templateRoot } = await materializeMvpAppTemplate({
      brief: {
        ...brief,
        productContext: { productName: 'OpsPilot', problem: 'Busywork' },
      },
      rootDir: root,
    });
    expect(templateRoot).toContain('mvp-app-template');
    const summary = summarizeScaffold(files);
    expect(summary.fileCount).toBeGreaterThan(5);
    expect(summary.hasBrief).toBe(true);
    const briefFile = files.find((f) => f.path === 'public/brief.json');
    expect(briefFile?.content).toContain('EXP-01A.1');
    expect(briefFile?.content).toContain('Join the Beta Waitlist');
    const parsed = JSON.parse(briefFile!.content) as {
      arms: Array<{ copy?: { hero?: string }; hero?: string }>;
    };
    expect(parsed.arms[0]?.copy?.hero).toContain('Validate demand first');
    expect(parsed.arms[0]?.hero).toBeUndefined();
    expect((parsed as { productContext?: { productName?: string } }).productContext?.productName).toBe(
      'OpsPilot',
    );
  });

  it('builds an agent prompt with ingest URL and arm paths', () => {
    const prompt = buildExperimentLandingPrompt({
      brief: {
        ...brief,
        productContext: {
          productName: 'OpsPilot',
          oneLiner: 'Cut busywork for operators',
          problem: 'Manual status chasing',
          audience: 'Ops leads',
        },
      },
    });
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
  });
});
