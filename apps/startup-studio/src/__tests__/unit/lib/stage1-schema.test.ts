import { describe, expect, it } from 'vitest';
import {
  deriveKingScore,
  emptyStage1Draft,
  stage1ProfileCompleteSchema,
  stage1ProfileDraftSchema,
  validateProfileFormPage,
} from '@/lib/founder-fit/artifacts/stage1-schema';
import { buildStage1LockedPayload } from '@/lib/founder-fit/stage1-project';

const completeDraft = {
  links: { linkedinUrl: '', githubUrl: '', portfolioUrl: '', twitterUrl: '' },
  uploadId: 'upload_demo_resume',
  resumeFilename: 'demo-resume.pdf',
  mirror: {
    domainTenure: '8 years B2B SaaS ops',
    techStack: 'Next.js + Postgres',
    distribution: 'Warm enterprise network',
    verifiedByFounder: true,
  },
  baselines: {
    functionalSuperpower: 'full_stack_ai' as const,
    warmNetworkBand: '3_10' as const,
    runwayMonths: 12,
    commitmentLevel: 'full_time' as const,
    validationBudget: '500_2500' as const,
    primaryMarketRegion: 'IN' as const,
    executionHistory: 'Shipped two internal tools and one paid pilot.',
  },
  governance: {
    ventureArchetype: 'bootstrapped_cashflow' as const,
    richVsKing: 'king' as const,
    dilutionOpenness: 'zero' as const,
  },
  agentMode: {
    selectedSuperpowers: ['gatekeeper', 'research'] as (
      | 'gatekeeper'
      | 'research'
      | 'gtm_sdr'
      | 'technical_architect'
    )[],
    pushbackIntensity: 'high' as const,
  },
};

describe('stage1ProfileDraftSchema', () => {
  it('accepts empty draft defaults', () => {
    const draft = emptyStage1Draft();
    expect(draft.links).toEqual({});
    expect(draft.mirror.verifiedByFounder).toBe(false);
    expect(draft.agentMode.selectedSuperpowers).toEqual([]);
    expect(stage1ProfileDraftSchema.safeParse(draft).success).toBe(true);
  });
});

describe('stage1ProfileCompleteSchema', () => {
  it('requires resume/bio upload + verified mirror', () => {
    const missingIngestion = stage1ProfileCompleteSchema.safeParse({
      ...completeDraft,
      uploadId: null,
      resumeFilename: null,
    });
    expect(missingIngestion.success).toBe(false);

    const unverified = stage1ProfileCompleteSchema.safeParse({
      ...completeDraft,
      mirror: { ...completeDraft.mirror, verifiedByFounder: false },
    });
    expect(unverified.success).toBe(false);

    expect(stage1ProfileCompleteSchema.safeParse(completeDraft).success).toBe(true);
  });
});

describe('validateProfileFormPage', () => {
  it('gates each Stage 1 page independently', () => {
    const empty = emptyStage1Draft();
    expect(validateProfileFormPage('ingestion', empty)).toMatch(/resume|bio/i);
    expect(
      validateProfileFormPage('ingestion', {
        ...empty,
        links: { ...empty.links, linkedinUrl: 'https://linkedin.com/in/demo' },
      }),
    ).toMatch(/resume|bio/i);
    expect(
      validateProfileFormPage('ingestion', {
        ...empty,
        uploadId: 'upload_demo',
        resumeFilename: 'bio.pdf',
      }),
    ).toBeNull();

    expect(validateProfileFormPage('mirror', empty)).toBeTruthy();
    expect(validateProfileFormPage('mirror', completeDraft)).toBeNull();

    expect(validateProfileFormPage('baselines', empty)).toBeTruthy();
    expect(validateProfileFormPage('baselines', completeDraft)).toBeNull();

    expect(validateProfileFormPage('scope', empty)).toBeTruthy();
    expect(validateProfileFormPage('scope', completeDraft)).toBeNull();
  });
});

describe('deriveKingScore + locked payload', () => {
  it('scores king + zero dilution high and attaches workspace rules', () => {
    expect(deriveKingScore({ richVsKing: 'king', dilutionOpenness: 'zero' })).toBe(0.95);
    expect(deriveKingScore({ richVsKing: 'rich', dilutionOpenness: 'high' })).toBe(0.05);

    const locked = buildStage1LockedPayload(completeDraft);
    const stage = locked.stage_1_profile_ambition;
    expect(stage.scope_and_governance.king_score).toBe(0.95);
    expect(stage.agent_operating_mode.workspace_rules.enforce_strict_stage_gates).toBe(true);
    expect(stage.agent_operating_mode.workspace_rules.disqualify_vc_pitching_tracks).toBe(true);
  });
});
