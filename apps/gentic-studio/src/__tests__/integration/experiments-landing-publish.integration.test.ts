import path from 'path';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildExperimentLandingPrompt } from '@/lib/experiments-landing/prompt-pack';
import { materializeMvpAppTemplate } from '@/lib/experiments-landing/scaffold-from-template';
import {
  buildExperimentLanding,
  createExperimentLanding,
  getExperimentLanding,
  publishExperimentLanding,
} from '@/lib/experiments-landing/service';
import { resetExperimentLandingStore } from '@/lib/experiments-landing/store';
import type { CreateExperimentLandingRequest } from '@/lib/experiments-landing/types';

/**
 * Integration: dry-run create → build → publish with the new multi-section / MUI
 * landing instructions and productContext brief.
 */
describe('experiments-landing publish with new instructions (integration)', () => {
  const brief: CreateExperimentLandingRequest = {
    tenantId: 'startup-studio',
    founderUserId: 'founder_it_1',
    launchOsProjectId: 'los_it_1',
    slug: 'it-ops-landing',
    title: 'OpsPilot Painted Door',
    eventIngestUrl: 'https://launchos.example.test/api/pretotyping/events',
    ingestToken: 'it_integration_token_abcdef12',
    locale: 'en',
    productContext: {
      productName: 'OpsPilot',
      oneLiner: 'Cut spreadsheet busywork for ops leads',
      problem: 'Status chasing across Slack and sheets',
      audience: 'Ops leads at mid-market companies',
      industry: 'B2B operations',
      valueProps: ['Concierge beta', 'Demand validation first'],
      differentiation: 'Beta Waitlist / Concierge painted door',
    },
    arms: [
      {
        expId: 'EXP-IT-01',
        icpId: 'ICP-IT-01',
        hypId: 'HYP-IT-01',
        path: '/e/ICP-IT-01',
        utmCampaign: 'exp-ICP-IT-01',
        copy: {
          hero: 'Stop chasing status — join the OpsPilot beta',
          subhead: 'Concierge beta for ops leads. Painted-door demand test.',
          proofBullets: [
            'Observable status-quo spend',
            'Human concierge during beta',
            'Feedback shapes what ships',
          ],
          ctaLabel: 'Join the Beta Waitlist',
          waitlistFraming: 'Beta Waitlist / Concierge — no live product yet.',
          surveyQuestions: [
            'What workaround do you use today?',
            'How urgent is this in 30 days?',
            'Open to a 20-minute concierge call?',
          ],
          faqAeo: [
            { q: 'Is the product live?', a: 'Not yet — demand test only.' },
            { q: 'Who is this for?', a: 'Ops leads at mid-market companies.' },
          ],
          seo: {
            title: 'OpsPilot Beta Waitlist',
            description: 'Painted-door waitlist for ops leads.',
          },
          sections: [
            {
              key: 'hero',
              title: 'Stop chasing status — join the OpsPilot beta',
              body: 'Concierge beta for ops leads.',
            },
            {
              key: 'problem',
              title: 'The problem',
              body: 'Status chasing across Slack and sheets',
              bullets: ['Observable status-quo spend'],
            },
            {
              key: 'solution',
              title: 'What early partners get',
              bullets: ['Human concierge during beta', 'Feedback shapes what ships'],
            },
            {
              key: 'waitlist',
              title: 'Join the Beta Waitlist',
              body: 'Beta Waitlist / Concierge — no live product yet.',
            },
            { key: 'faq', title: 'FAQ' },
          ],
        },
      },
    ],
  };

  beforeEach(() => {
    process.env.STUDIO_EXPERIMENT_LANDING_DRY_RUN = '1';
    process.env.STUDIO_FORCE_MEMORY = '1';
    resetExperimentLandingStore();
  });

  it('scaffolds MUI landing files and publishes a ready appUrl with instruction prompt', async () => {
    const root = path.resolve(__dirname, '../../../../../');
    const { files } = await materializeMvpAppTemplate({ brief, rootDir: root });

    const prompt = buildExperimentLandingPrompt({ brief });
    expect(prompt).toContain('AppRouterCacheProvider');
    expect(prompt).toContain('@mui/material');
    expect(prompt).toContain('3–5 sections');
    expect(prompt).toContain('OpsPilot');
    expect(prompt).toContain('InputLabel');
    expect(prompt).toContain(brief.eventIngestUrl);

    const pkg = files.find((f) => f.path === 'package.json')?.content || '';
    expect(pkg).toContain('@mui/material-nextjs');
    expect(files.some((f) => f.path === 'src/components/AppProviders.tsx')).toBe(true);
    expect(files.some((f) => f.path === 'src/theme/theme.ts')).toBe(true);

    const briefJson = JSON.parse(
      files.find((f) => f.path === 'public/brief.json')!.content,
    ) as {
      productContext: { productName: string };
      arms: Array<{ copy: { sections: unknown[] } }>;
    };
    expect(briefJson.productContext.productName).toBe('OpsPilot');
    expect(briefJson.arms[0].copy.sections).toHaveLength(5);

    const slug = `it-ops-landing-${Date.now()}`;
    const created = await createExperimentLanding({ ...brief, slug });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.landing.arms[0].path).toBe('/e/ICP-IT-01');

    const built = await buildExperimentLanding(created.landing.id);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(built.landing.agentId || built.landing.runId || built.landing.status).toBeTruthy();

    const afterBuild = await getExperimentLanding(created.landing.id);
    expect(afterBuild.ok).toBe(true);
    if (!afterBuild.ok) return;
    // Service stores a prompt preview from the new instruction pack
    expect(afterBuild.landing.status === 'building' || afterBuild.landing.status === 'ready').toBe(
      true,
    );

    const published = await publishExperimentLanding(created.landing.id);
    expect(published.ok).toBe(true);
    if (!published.ok) return;
    expect(published.landing.status).toBe('ready');
    expect(published.landing.appUrl).toMatch(/https:\/\//);
    expect(published.landing.arms?.[0]?.utmCampaign).toBe('exp-ICP-IT-01');
  });
});
