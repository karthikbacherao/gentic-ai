import { describe, expect, it } from 'vitest';
import {
  enrichCompiledGraphHumanApprovalSteps,
  enrichHumanApprovalStepConfig,
  hitlNotifyFieldsFromStepConfig,
  inferHitlReviewersFromTexts,
  mergeHitlApprovalDraftIntoStepConfig,
  parseHitlStepConfig,
  pickAgentOutputFromTransitionPayload,
  resolveHitlStepConfigForDispatch,
} from './hitl-step-config';

describe('parseHitlStepConfig', () => {
  it('parses hitl block with reviewers', () => {
    const r = parseHitlStepConfig({
      hitl: {
        reviewers: ['a@example.com', 'b@example.com'],
        requestTitle: 'Sign contract',
      },
    });
    expect('error' in r).toBe(false);
    if (!('error' in r)) {
      expect(r.reviewers).toHaveLength(2);
      expect(r.requestTitle).toBe('Sign contract');
    }
  });

  it('supports legacy top-level reviewers', () => {
    const r = parseHitlStepConfig({ reviewers: ['legacy@example.com'] });
    expect('error' in r).toBe(false);
    if (!('error' in r)) {
      expect(r.reviewers).toEqual(['legacy@example.com']);
    }
  });
});

describe('hitlNotifyFieldsFromStepConfig', () => {
  it('extracts webhook fields', () => {
    const f = hitlNotifyFieldsFromStepConfig({
      hitl: { reviewers: ['x@y.com'], summary: 'Please review' },
    });
    expect(f.reviewers).toEqual(['x@y.com']);
    expect(f.summary).toBe('Please review');
  });
});

describe('enrichHumanApprovalStepConfig', () => {
  it('infers reviewers from approval line in workflow source', () => {
    const source = [
      'Step 1: Extract lead',
      'Step 3: Send the email for approval to reviewer@example.com',
    ].join('\n');
    const stepConfig = enrichHumanApprovalStepConfig(
      { kind: 'human_approval' },
      [source.split('\n')[1]!],
    );
    const parsed = parseHitlStepConfig(stepConfig);
    expect('error' in parsed).toBe(false);
    if (!('error' in parsed)) {
      expect(parsed.reviewers).toEqual(['reviewer@example.com']);
    }
  });

  it('enrichCompiledGraphHumanApprovalSteps sets stepConfig on graph', () => {
    const graph = enrichCompiledGraphHumanApprovalSteps(
      {
        steps: [{ kind: 'human_approval', title: 'Approval to ops@co.com', order: 0 }],
      },
      'Send for approval to ops@co.com',
    );
    const parsed = parseHitlStepConfig(graph.steps[0]?.stepConfig);
    expect('error' in parsed).toBe(false);
    if (!('error' in parsed)) {
      expect(parsed.reviewers).toContain('ops@co.com');
    }
  });
});

describe('resolveHitlStepConfigForDispatch', () => {
  it('uses instance input when stepConfig is missing', () => {
    const r = resolveHitlStepConfigForDispatch({
      inputPayloadJson: { note: 'Please approve at approver@gentic.in' },
    });
    expect('error' in r).toBe(false);
    if (!('error' in r)) {
      expect(r.reviewers).toEqual(['approver@gentic.in']);
    }
  });
});

describe('mergeHitlApprovalDraftIntoStepConfig', () => {
  it('adds approvalDraft and detailHtml from prior step output', () => {
    const merged = mergeHitlApprovalDraftIntoStepConfig(
      { hitl: { reviewers: ['r@example.com'] } },
      'Subject: Hello\n\nBody text',
    );
    const parsed = parseHitlStepConfig(merged);
    expect('error' in parsed).toBe(false);
    if (!('error' in parsed)) {
      expect(parsed.approvalDraft).toContain('Subject: Hello');
      expect(parsed.summary).toContain('review');
    }
  });
});

describe('pickAgentOutputFromTransitionPayload', () => {
  it('reads agentOutput string', () => {
    expect(
      pickAgentOutputFromTransitionPayload({ agentOutput: '  draft body  ' }),
    ).toBe('draft body');
  });
});

describe('inferHitlReviewersFromTexts', () => {
  it('dedupes emails case-insensitively', () => {
    expect(
      inferHitlReviewersFromTexts(['Contact A@B.com and a@b.com']),
    ).toEqual(['a@b.com']);
  });
});
