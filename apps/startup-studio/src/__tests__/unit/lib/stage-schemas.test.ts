import { describe, expect, it } from 'vitest';
import {
  emptyStage2Draft,
  stage2MindsetCompleteSchema,
} from '@/lib/founder-fit/artifacts/stage2-schema';
import {
  emptyStage3Draft,
  stage3CapabilityCompleteSchema,
} from '@/lib/founder-fit/artifacts/stage3-schema';
import {
  emptyStage4Draft,
  stage4FmfCompleteSchema,
} from '@/lib/founder-fit/artifacts/stage4-schema';

describe('stage 2–4 zod schemas', () => {
  it('accepts empty drafts', () => {
    expect(emptyStage2Draft().probeAnswers).toEqual([]);
    expect(emptyStage3Draft().ikigai.zeroCapitalProblem).toBe('');
    expect(emptyStage4Draft().anchors).toEqual({});
  });

  it('requires complete stage payloads', () => {
    expect(stage2MindsetCompleteSchema.safeParse(emptyStage2Draft()).success).toBe(false);
    expect(stage3CapabilityCompleteSchema.safeParse(emptyStage3Draft()).success).toBe(false);
    expect(stage4FmfCompleteSchema.safeParse(emptyStage4Draft()).success).toBe(false);

    expect(
      stage4FmfCompleteSchema.safeParse({
        anchors: {
          broadIndustry: 'b2b_saas',
          buyerClass: 'smb',
          primaryValueVector: 'cost_reduction',
        },
      }).success,
    ).toBe(true);

    expect(
      stage4FmfCompleteSchema.safeParse({
        anchors: {
          broadIndustry: 'proptech',
          buyerClass: 'prosumer_developer',
          primaryValueVector: 'workflow_productivity',
        },
      }).success,
    ).toBe(true);

    expect(
      stage4FmfCompleteSchema.safeParse({
        anchors: {
          broadIndustry: 'other',
          buyerClass: 'smb',
          primaryValueVector: 'cost_reduction',
        },
      }).success,
    ).toBe(false);

    expect(
      stage4FmfCompleteSchema.safeParse({
        anchors: {
          broadIndustry: 'other',
          broadIndustryOther: 'Agricultural supply-chain SaaS',
          buyerClass: 'smb',
          primaryValueVector: 'cost_reduction',
        },
      }).success,
    ).toBe(true);
  });
});
