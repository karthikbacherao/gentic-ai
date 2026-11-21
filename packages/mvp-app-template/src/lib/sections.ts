import type { ExperimentArm, ExperimentArmCopy, ExperimentBrief, LandingSection } from '@/lib/config';

/**
 * Resolve landing sections from explicit copy.sections or brief fields.
 * Supported keys agents may emit: hero, problem, solution, proof, features,
 * audience, waitlist, faq (plus optional extras rendered as content blocks).
 */
export function resolveLandingSections(
  arm: ExperimentArm,
  brief: ExperimentBrief,
): LandingSection[] {
  const copy = arm.copy;
  if (copy.sections && copy.sections.length > 0) {
    return copy.sections.slice(0, 8);
  }

  const productName = brief.productContext?.productName || brief.title;
  const problem =
    brief.productContext?.problem ||
    copy.proofBullets[0] ||
    copy.subhead;
  const audience =
    brief.productContext?.audience ||
    copy.faqAeo.find((f) => /who/i.test(f.q))?.a ||
    'Early design partners';
  const valueProps =
    brief.productContext?.valueProps?.length
      ? brief.productContext.valueProps
      : copy.proofBullets;

  return [
    {
      key: 'hero',
      title: copy.hero,
      body: copy.subhead,
    },
    {
      key: 'problem',
      title: 'The problem',
      body: problem,
      bullets: copy.proofBullets.slice(0, 3),
    },
    {
      key: 'solution',
      title: `What ${productName} is exploring`,
      body: `A concierge beta for ${audience}. ${
        brief.productContext?.oneLiner || copy.subhead
      }`,
      bullets: valueProps.slice(0, 4),
    },
    {
      key: 'waitlist',
      title: 'Join the Beta Waitlist',
      body: copy.waitlistFraming,
    },
    {
      key: 'faq',
      title: 'FAQ',
      body: 'Straight answers for buyers evaluating this painted-door test.',
    },
  ].slice(0, 5);
}

export function sectionByKey(sections: LandingSection[], key: string): LandingSection | undefined {
  return sections.find((s) => s.key === key);
}

export function copyHasSections(copy: ExperimentArmCopy): boolean {
  return Boolean(copy.sections && copy.sections.length > 0);
}
