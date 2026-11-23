import type { Phase71IngestPack } from '@/lib/mvp-launch/ingest/phase71-ingest';
import type { HomepageCopyDraft, HomepageSection } from '@/lib/mvp-launch/artifacts/schemas';
import { PHASE71_MASTER_ARTIFACT_KEY } from '@/lib/mvp/artifacts/keys';
import { STAGE711_ARTIFACT_KEY } from '@/lib/mvp/artifacts/keys';
import { targetSectionCount } from './section-count';

const KIND_ORDER = [
  'hero',
  'problem',
  'solution',
  'features',
  'proof',
  'audience',
  'onboarding',
  'faq',
  'final_cta',
] as const;

function pickKinds(count: 5 | 6 | 7 | 8 | 9): (typeof KIND_ORDER)[number][] {
  if (count === 5) {
    return ['hero', 'problem', 'solution', 'features', 'final_cta'];
  }
  if (count === 6) {
    return ['hero', 'problem', 'solution', 'features', 'audience', 'final_cta'];
  }
  if (count === 7) {
    return ['hero', 'problem', 'solution', 'features', 'proof', 'audience', 'final_cta'];
  }
  if (count === 8) {
    return [
      'hero',
      'problem',
      'solution',
      'features',
      'proof',
      'audience',
      'faq',
      'final_cta',
    ];
  }
  return [...KIND_ORDER];
}

/** Deterministic homepage draft from locked PRD ingest (stub provider). */
export function prefillHomepageFromIngest(ingest: Phase71IngestPack): HomepageCopyDraft {
  const sectionCountTarget = targetSectionCount({
    mustHaveCount: ingest.mustHaveCount,
    journeyCount: ingest.journeyCount,
  });
  const mustNames = ingest.features
    .filter((f) => f.moscow === 'must' && f.targetRelease === 'v1.0')
    .map((f) => f.name)
    .slice(0, 6);
  const journey = ingest.journeys[0];
  const claim = ingest.landingPromiseClaims[0]?.claim;
  const wedge = ingest.wedgeStatement?.trim();
  const kinds = pickKinds(sectionCountTarget);

  const sections: HomepageSection[] = kinds.map((kind, index) => {
    const id = `hs-${index + 1}`;
    switch (kind) {
      case 'hero':
        return {
          id,
          kind,
          headline: ingest.releaseName,
          body:
            claim ||
            wedge ||
            journey?.ahaOutcome ||
            'Ship the core Aha! for your beachhead customers.',
          ctaLabel: 'Get started',
          ctaHrefHint: '/login?next=/app',
        };
      case 'problem':
        return {
          id,
          kind,
          headline: 'The problem',
          body:
            journey?.trigger ||
            'Your beachhead buyers waste time on workarounds that should be productized.',
        };
      case 'solution':
        return {
          id,
          kind,
          headline: 'How it works',
          body:
            journey?.ahaOutcome ||
            wedge ||
            'A focused workflow that delivers the core outcome in one happy path.',
        };
      case 'features':
        return {
          id,
          kind,
          headline: 'What ships in v1',
          body: 'Must-Have capabilities from your locked MVP PRD.',
          bullets: mustNames.length ? mustNames : ['Core happy-path workflow'],
        };
      case 'proof':
        return {
          id,
          kind,
          headline: 'Why this matters now',
          body:
            claim ||
            'Validated demand from pretotyping — Soft Launch focuses on activation, not vanity clicks.',
        };
      case 'audience':
        return {
          id,
          kind,
          headline: 'Built for your beachhead',
          body:
            journey?.persona ||
            (ingest.beachheadIcpIds.length
              ? `Beachhead ICPs: ${ingest.beachheadIcpIds.join(', ')}`
              : 'Your primary beachhead ICP from Phase 6–7.'),
        };
      case 'onboarding':
        return {
          id,
          kind,
          headline: 'Getting started',
          body:
            ingest.activationGoals[0] ||
            'Invite-only Soft Launch: activate on the core journey within the first session.',
        };
      case 'faq':
        return {
          id,
          kind,
          headline: 'FAQ',
          body: 'Common objections from discovery — answered with your scoped non-goals in mind.',
          bullets: (ingest.explicitNonGoals || []).slice(0, 3),
        };
      case 'final_cta':
        return {
          id,
          kind,
          headline: 'Ready to try it?',
          body: 'Join the Soft Launch cohort and get access to the MVP.',
          ctaLabel: 'Request access',
          ctaHrefHint: '/login?next=/app',
        };
      default:
        return { id, kind, headline: kind, body: '' };
    }
  });

  return {
    processStep: 'edit',
    releaseName: ingest.releaseName,
    sectionCountTarget,
    sections,
    sourceArtifactKeys: [PHASE71_MASTER_ARTIFACT_KEY, STAGE711_ARTIFACT_KEY],
  };
}
