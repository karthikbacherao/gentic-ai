import type { Stage1ProfileDraft } from '@/lib/founder-fit/artifacts/stage1-schema';
import type { ResumeExtract } from './extract-schema';

/** Apply parse suggestions onto a draft without overwriting founder-edited non-empty fields. */
export function applyResumeExtractToDraft(
  draft: Stage1ProfileDraft,
  extract: ResumeExtract,
): Stage1ProfileDraft {
  return {
    ...draft,
    mirror: {
      ...draft.mirror,
      domainTenure: draft.mirror.domainTenure?.trim()
        ? draft.mirror.domainTenure
        : extract.domainTenure || draft.mirror.domainTenure || '',
      techStack: draft.mirror.techStack?.trim()
        ? draft.mirror.techStack
        : extract.techStack || draft.mirror.techStack || '',
      distribution: draft.mirror.distribution?.trim()
        ? draft.mirror.distribution
        : extract.distribution || draft.mirror.distribution || '',
      verifiedByFounder: false,
    },
    baselines: {
      ...draft.baselines,
      executionHistory: draft.baselines.executionHistory?.trim()
        ? draft.baselines.executionHistory
        : extract.executionHistory || draft.baselines.executionHistory || '',
      functionalSuperpower:
        draft.baselines.functionalSuperpower ||
        extract.functionalSuperpowerHint ||
        undefined,
    },
  };
}
