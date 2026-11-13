import { describe, expect, it } from 'vitest';
import {
  extractPlainTextFromBytes,
  resolveInterviewSourceText,
} from '@/lib/problem-validation/extract/interview-source';
import { extractMomTestEvidenceStub } from '@/lib/problem-validation/extract/mom-test-evidence';

describe('extractPlainTextFromBytes', () => {
  it('reads utf8 text files', () => {
    const result = extractPlainTextFromBytes({
      filename: 'notes.txt',
      bytes: Buffer.from('Walked through last lease batch. Paid $400/lease.'),
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.text).toContain('$400');
  });

  it('fails closed for pdf with paste suggestion', () => {
    const result = extractPlainTextFromBytes({
      filename: 'call.pdf',
      bytes: Buffer.from('%PDF'),
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.suggestPaste).toBe(true);
  });
});

describe('extractMomTestEvidenceStub', () => {
  it('extracts money and hours anchors', () => {
    const draft = extractMomTestEvidenceStub({
      sourceText:
        'Last month we paid $7,600 to paralegals and spent 22 hours re-checking Excel before Yardi upload.',
      segmentId: 'ICP-01',
    });
    expect(draft.hardCostUsd).toBe(7600);
    expect(draft.hardHours).toBe(22);
    expect(draft.icpFit).toBe('strong');
    expect(draft.workaroundTools.toLowerCase()).toContain('excel');
  });
});

describe('resolveInterviewSourceText', () => {
  it('prefers paste over extracted file text', () => {
    expect(
      resolveInterviewSourceText({
        pastedText: 'paste wins',
        extractedPlainText: 'file text',
      }),
    ).toBe('paste wins');
  });
});
