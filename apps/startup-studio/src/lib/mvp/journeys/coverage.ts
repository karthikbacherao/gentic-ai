import type { FeatureCandidate, UserJourney } from '@/lib/mvp/artifacts/schemas';

const MAX_JOURNEYS = 4;
const MAX_STEPS = 10;

/** Imperative step label when we must attach a feature for coverage. */
export function actionLabelForFeature(f: Pick<FeatureCandidate, 'name' | 'deliveryMode'>): string {
  const name = (f.name || 'capability').trim().replace(/\s+/g, ' ');
  if (f.deliveryMode === 'concierge') {
    return `Walk through ${name} with the partner`;
  }
  if (f.deliveryMode === 'hybrid') {
    return `Complete ${name} (assisted)`;
  }
  // Prefer verb-first; avoid dumping the raw feature title alone.
  if (/^(upload|review|export|confirm|create|send|invite|connect|run|set|view|check|complete)\b/i.test(name)) {
    return name;
  }
  return `Use ${name}`;
}

/**
 * Soft-normalize Gemini journey steps that pasted feature/friction copy as labels.
 * Keeps featId coverage intact; rewrites labels to short imperative actions.
 */
export function normalizeJourneyStepLabels(
  features: FeatureCandidate[],
  journeys: UserJourney[],
): UserJourney[] {
  const byId = new Map(features.map((f) => [f.featId, f]));
  return journeys.map((j) => ({
    ...j,
    steps: j.steps.map((step) => {
      const feat = step.featId ? byId.get(step.featId) : undefined;
      const label = (step.label || '').trim();
      if (!feat) return step;
      const featName = (feat.name || '').trim();
      const looksLikeFeatureDump =
        !label ||
        label === featName ||
        (featName.length > 12 && label.toLowerCase().includes(featName.toLowerCase().slice(0, 24))) ||
        /^(stop losing|period-end|this slice|batch volume)/i.test(label) ||
        label.length > 90;
      if (!looksLikeFeatureDump) return step;
      return { ...step, label: actionLabelForFeature(feat) };
    }),
  }));
}

export function mustHaveFeatures(features: FeatureCandidate[]): FeatureCandidate[] {
  return features.filter((f) => f.moscow === 'must' && f.targetRelease === 'v1.0');
}

export function coveredFeatIds(journeys: UserJourney[]): Set<string> {
  const covered = new Set<string>();
  for (const uj of journeys) {
    for (const step of uj.steps) {
      if (step.featId) covered.add(step.featId);
    }
  }
  return covered;
}

function nextUjId(journeys: UserJourney[]): string {
  let max = 0;
  for (const j of journeys) {
    const match = /^UJ-(\d+)$/i.exec(j.ujId.trim());
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `UJ-${String(max + 1).padStart(2, '0')}`;
}

/**
 * Guarantee every Must-Have v1.0 feature appears on at least one journey step.
 * Fills remaining capacity on existing journeys, then opens new journeys (≤ 4).
 */
export function ensureMustHaveJourneyCoverage(
  features: FeatureCandidate[],
  journeys: UserJourney[],
  opts?: { personaHint?: string; triggerHint?: string; ahaHint?: string },
): UserJourney[] {
  const must = mustHaveFeatures(features);
  if (!must.length) return journeys;

  const next = journeys.map((j) => ({
    ...j,
    steps: [...j.steps],
  }));

  const uncovered = must.filter((f) => !coveredFeatIds(next).has(f.featId));
  if (!uncovered.length) return next.length ? next : journeys;

  let cursor = 0;
  while (cursor < uncovered.length) {
    let target = next.find((j) => j.steps.length < MAX_STEPS);
    if (!target) {
      if (next.length >= MAX_JOURNEYS) {
        // Last resort: overwrite padding on the fullest journey under max by
        // appending only if somehow under max; otherwise stop and leave gap
        // (validation will surface remaining gaps).
        break;
      }
      const ujId = nextUjId(next);
      target = {
        ujId,
        persona: opts?.personaHint || 'Beachhead persona',
        trigger: opts?.triggerHint || 'Acute workflow failure',
        ahaOutcome: opts?.ahaHint || 'Core Aha! delivered end-to-end',
        steps: [],
        approved: false,
      };
      next.push(target);
    }

    while (cursor < uncovered.length && target.steps.length < MAX_STEPS) {
      const f = uncovered[cursor];
      target.steps.push({
        stepId: `${target.ujId}-S${target.steps.length + 1}`,
        label: actionLabelForFeature(f),
        featId: f.featId,
        conciergeHandoff: f.deliveryMode === 'concierge',
      });
      cursor += 1;
    }
  }

  // Ensure every journey has ≥1 step (schema min).
  return next.filter((j) => j.steps.length > 0);
}

/**
 * Build 1–4 journeys that collectively cover every Must-Have (preferred stub path).
 */
export function buildCoveringJourneys(
  features: FeatureCandidate[],
  opts?: {
    personaHints?: string[];
    triggerHint?: string;
    ahaHint?: string;
    preferredJourneyCount?: number;
  },
): UserJourney[] {
  const must = mustHaveFeatures(features);
  if (!must.length) {
    return [
      {
        ujId: 'UJ-01',
        persona: opts?.personaHints?.[0] || 'Beachhead persona',
        trigger: opts?.triggerHint || 'Acute workflow failure',
        ahaOutcome: opts?.ahaHint || 'Core Aha! delivered end-to-end',
        steps: [{ stepId: 'S1-1', label: 'Complete core workflow', featId: undefined }],
        approved: false,
      },
    ];
  }

  const preferred = Math.min(
    MAX_JOURNEYS,
    Math.max(1, opts?.preferredJourneyCount || Math.min(2, Math.ceil(must.length / 5))),
  );

  // Split must-haves across journeys, ≤ MAX_STEPS each (aim ~5–7).
  const chunkSize = Math.min(MAX_STEPS, Math.max(5, Math.ceil(must.length / preferred)));
  const journeys: UserJourney[] = [];
  for (let i = 0; i < must.length && journeys.length < MAX_JOURNEYS; i += chunkSize) {
    const slice = must.slice(i, i + chunkSize);
    const idx = journeys.length;
    journeys.push({
      ujId: `UJ-${String(idx + 1).padStart(2, '0')}`,
      persona: opts?.personaHints?.[idx] || opts?.personaHints?.[0] || 'Beachhead persona',
      trigger: opts?.triggerHint || 'Acute workflow failure',
      ahaOutcome: opts?.ahaHint || 'Core Aha! delivered end-to-end',
      steps: slice.map((f, si) => ({
        stepId: `S${idx + 1}-${si + 1}`,
        label: actionLabelForFeature(f),
        featId: f.featId,
        conciergeHandoff: f.deliveryMode === 'concierge',
      })),
      approved: false,
    });
  }

  return ensureMustHaveJourneyCoverage(features, journeys, {
    personaHint: opts?.personaHints?.[0],
    triggerHint: opts?.triggerHint,
    ahaHint: opts?.ahaHint,
  });
}

/** Replace painted-door / funnel metric aha text with a product-win placeholder. */
export function normalizeJourneyAhaOutcomes(journeys: UserJourney[]): UserJourney[] {
  return journeys.map((j) => {
    const aha = (j.ahaOutcome || '').trim();
    const looksLikeMetrics =
      /\d+\s*%/.test(aha) ||
      /\b(visitor|conversion|pilot deposit|design partner|CR_High|sample size)\b/i.test(aha);
    if (!looksLikeMetrics) return j;
    return {
      ...j,
      ahaOutcome: 'Persona finishes the core job and sees a clear, trustworthy result',
    };
  });
}

export function createBlankJourney(
  existing: UserJourney[],
  opts?: { personaHint?: string; featId?: string },
): UserJourney {
  const ujId = nextUjId(existing);
  return {
    ujId,
    persona: opts?.personaHint || '',
    trigger: '',
    ahaOutcome: '',
    steps: [
      {
        stepId: `${ujId}-S1`,
        label: 'First step',
        featId: opts?.featId,
      },
    ],
    approved: false,
  };
}
