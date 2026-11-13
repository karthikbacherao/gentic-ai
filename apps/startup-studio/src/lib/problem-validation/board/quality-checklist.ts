import type {
  InterviewSource,
  ManualQualityChecklist,
  MomTestEvidenceFields,
} from '@/lib/problem-validation/artifacts/board-schema';

export function hasInterviewSource(source: InterviewSource): boolean {
  const paste = (source.pastedText ?? '').trim().length > 0;
  const files = (source.uploadIds ?? []).length > 0;
  const plain = (source.extractedPlainText ?? '').trim().length > 0;
  return paste || files || plain;
}

export function evaluateMomTestPass(input: {
  source: InterviewSource;
  extractConfirmed: boolean;
  evidence?: MomTestEvidenceFields;
  checklist: ManualQualityChecklist;
}): { pass: boolean; reason?: string } {
  if (!hasInterviewSource(input.source)) {
    return { pass: false, reason: 'MISSING_INTERVIEW_NOTES_OR_TRANSCRIPT' };
  }
  if (!input.extractConfirmed || !input.evidence) {
    return { pass: false, reason: 'EXTRACT_NOT_CONFIRMED' };
  }
  if (input.checklist.talkRatioBand === 'over_50') {
    return { pass: false, reason: 'FOUNDER_TALK_RATIO_OVER_50' };
  }
  if (!input.checklist.noPitchAttestation) {
    return { pass: false, reason: 'PITCH_OR_HYPOTHETICALS_ATTESTED' };
  }
  const hasAnchor =
    input.checklist.hasQuantifiedPastAnchor ||
    input.evidence.hardCostUsd != null ||
    input.evidence.hardHours != null ||
    Boolean(input.evidence.hardCostNotes?.trim());
  if (!hasAnchor) {
    return { pass: false, reason: 'NO_QUANTIFIED_PAST_ANCHOR' };
  }
  if (!input.checklist.networkTypeRecorded) {
    return { pass: false, reason: 'NETWORK_TYPE_MISSING' };
  }
  return { pass: true };
}
