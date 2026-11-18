import type { HomepageCopyDraft } from '@/lib/mvp-launch/artifacts/schemas';

export function validateHomepageForLock(draft: HomepageCopyDraft): string | null {
  const sections = draft.sections || [];
  if (sections.length < 5) return 'Homepage needs at least 5 sections';
  if (sections.length > 9) return 'Homepage can have at most 9 sections';
  if (!sections.some((s) => s.kind === 'final_cta')) {
    return 'Homepage must include a Final CTA section';
  }
  for (const s of sections) {
    if (!s.headline?.trim() || !s.body?.trim()) {
      return `Section "${s.kind}" needs a headline and body`;
    }
  }
  if (!draft.releaseName?.trim()) return 'Release name is required';
  return null;
}
