import type { FeatureCandidate, UserJourney } from '@/lib/mvp/artifacts/schemas';
import { normalizeUserJourney } from '@/lib/mvp/artifacts/schemas';

const MAX_JOURNEYS = 4;
const MAX_STEPS = 10;

const VERB_FIRST =
  /^(upload|review|export|confirm|create|send|invite|connect|run|set|view|check|complete|reconcile|compare|approve|share|schedule|capture|map|validate|walk|open|select|enter|submit|download|notify|assign|collect|prepare|generate|draft|sign|pay|book|scan|flag|fix|resolve|triage)\b/i;

function firstClause(text: string, maxLen = 80): string {
  return (
    text
      .trim()
      .replace(/\s+/g, ' ')
      .split(/[.!;?\n]/)[0]
      ?.trim()
      .slice(0, maxLen) || ''
  );
}

function shortNoun(name: string): string {
  const cleaned = name
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\b(exposing|that|which|so that)\b.*$/i, '')
    .trim();
  if (cleaned.length <= 48) return cleaned || 'this step';
  return `${cleaned.slice(0, 45).trim()}…`;
}

/** Imperative user-action label derived from a feature (for narrative steps only). */
export function actionLabelForFeature(
  f: Pick<FeatureCandidate, 'name' | 'deliveryMode' | 'valueSummary'>,
): string {
  const fromSummary = firstClause(f.valueSummary || '');
  if (fromSummary && VERB_FIRST.test(fromSummary)) return fromSummary;

  const name = (f.name || 'capability').trim().replace(/\s+/g, ' ');
  if (f.deliveryMode === 'concierge') {
    return `Walk the partner through ${shortNoun(name)}`;
  }
  if (f.deliveryMode === 'hybrid') {
    return `Complete ${shortNoun(name)} with light assistance`;
  }
  if (VERB_FIRST.test(name)) return firstClause(name);

  const noun = shortNoun(name);
  if (/mismatch|reconcil|varian|leak/i.test(name)) return `Review and resolve ${noun}`;
  if (/export|pack|report|audit/i.test(name)) return `Export ${noun}`;
  if (/upload|import|ingest/i.test(name)) return `Upload ${noun}`;
  if (/invite|partner|seat|access/i.test(name)) return `Invite the partner into ${noun}`;
  if (/dashboard|status|monitor/i.test(name)) return `Check ${noun}`;
  return `Complete ${noun}`;
}

export function mustHaveFeatures(features: FeatureCandidate[]): FeatureCandidate[] {
  return features.filter((f) => f.moscow === 'must' && f.targetRelease === 'v1.0');
}

/** Feature IDs tagged on journeys (journey-level chips). */
export function coveredFeatIds(journeys: UserJourney[]): Set<string> {
  const covered = new Set<string>();
  for (const uj of journeys) {
    for (const id of uj.featIds || []) {
      if (id) covered.add(id);
    }
  }
  return covered;
}

/** Must-Have v1.0 IDs not yet tagged on any journey. */
export function missingMustHaveFeatIds(
  features: FeatureCandidate[],
  journeys: UserJourney[],
): string[] {
  const covered = coveredFeatIds(journeys);
  return mustHaveFeatures(features)
    .map((f) => f.featId)
    .filter((id) => !covered.has(id));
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
 * Soft-normalize step labels that look like feature/friction dumps.
 * Does not touch journey.featIds.
 */
export function normalizeJourneyStepLabels(
  features: FeatureCandidate[],
  journeys: UserJourney[],
): UserJourney[] {
  const names = new Set(
    features.map((f) => (f.name || '').trim().toLowerCase()).filter(Boolean),
  );
  return journeys.map((j) =>
    normalizeUserJourney({
      ...j,
      steps: j.steps.map((step) => {
        const label = (step.label || '').trim();
        if (!label) {
          return { ...step, label: 'Complete this step' };
        }
        if (VERB_FIRST.test(label) && label.length <= 90) {
          return { ...step, label };
        }
        const lower = label.toLowerCase();
        const matched = features.find(
          (f) => f.name && lower === f.name.trim().toLowerCase(),
        );
        if (matched || names.has(lower) || label.length > 90) {
          return {
            ...step,
            label: matched
              ? actionLabelForFeature(matched)
              : firstClause(label) || 'Complete this step',
          };
        }
        return { ...step, label };
      }),
    }),
  );
}

function narrativeStepsForSlice(
  ujId: string,
  slice: FeatureCandidate[],
  triggerHint?: string,
): UserJourney['steps'] {
  // Chronological happy path — a few actions, not one step per feature.
  const actions = slice.slice(0, 5).map((f) => actionLabelForFeature(f));
  const steps: UserJourney['steps'] = [
    {
      stepId: `${ujId}-S1`,
      label: triggerHint
        ? `Start from: ${firstClause(triggerHint, 60)}`
        : 'Open the workspace for this session',
    },
  ];
  actions.forEach((label, i) => {
    if (steps.length >= MAX_STEPS - 1) return;
    steps.push({
      stepId: `${ujId}-S${steps.length + 1}`,
      label,
      conciergeHandoff: slice[i]?.deliveryMode === 'concierge' || undefined,
    });
  });
  if (steps.length < MAX_STEPS) {
    steps.push({
      stepId: `${ujId}-S${steps.length + 1}`,
      label: 'Confirm the Aha! result and leave ready to share',
    });
  }
  return steps.slice(0, MAX_STEPS);
}

/**
 * Ensure every Must-Have is tagged on ≥1 journey via featIds chips.
 * Does not invent one step per feature — only distributes featIds / adds a journey if needed.
 */
export function ensureMustHaveJourneyCoverage(
  features: FeatureCandidate[],
  journeys: UserJourney[],
  opts?: { personaHint?: string; triggerHint?: string; ahaHint?: string },
): UserJourney[] {
  const must = mustHaveFeatures(features);
  if (!must.length) {
    return journeys.map((j) => normalizeUserJourney(j));
  }

  const next = journeys.map((j) => normalizeUserJourney(j));
  const uncovered = must.filter((f) => !coveredFeatIds(next).has(f.featId));
  if (!uncovered.length) return next;

  // Spread missing IDs onto existing journeys (round-robin).
  if (next.length) {
    let i = 0;
    for (const f of uncovered) {
      const target = next[i % next.length];
      target.featIds = Array.from(new Set([...(target.featIds || []), f.featId]));
      i += 1;
    }
    return next;
  }

  // No journeys yet — create up to 2 covering journeys with narrative steps.
  return buildCoveringJourneys(features, {
    personaHints: opts?.personaHint ? [opts.personaHint] : undefined,
    triggerHint: opts?.triggerHint,
    ahaHint: opts?.ahaHint,
    preferredJourneyCount: 2,
  });
}

/**
 * Build 1–4 narrative journeys; tag Must-Haves on journey.featIds (not per step).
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
      normalizeUserJourney({
        ujId: 'UJ-01',
        persona: opts?.personaHints?.[0] || 'Beachhead persona',
        trigger: opts?.triggerHint || 'Acute workflow failure',
        ahaOutcome: opts?.ahaHint || 'Core Aha! delivered end-to-end',
        steps: [{ stepId: 'S1-1', label: 'Complete core workflow' }],
        featIds: [],
        approved: false,
      }),
    ];
  }

  const preferred = Math.min(
    MAX_JOURNEYS,
    Math.max(1, opts?.preferredJourneyCount || Math.min(2, Math.ceil(must.length / 5))),
  );

  const chunkSize = Math.max(1, Math.ceil(must.length / preferred));
  const journeys: UserJourney[] = [];
  for (let i = 0; i < must.length && journeys.length < MAX_JOURNEYS; i += chunkSize) {
    const slice = must.slice(i, i + chunkSize);
    const idx = journeys.length;
    const ujId = `UJ-${String(idx + 1).padStart(2, '0')}`;
    journeys.push(
      normalizeUserJourney({
        ujId,
        persona: opts?.personaHints?.[idx] || opts?.personaHints?.[0] || 'Beachhead persona',
        trigger: opts?.triggerHint || 'Acute workflow failure',
        ahaOutcome: opts?.ahaHint || 'Core Aha! delivered end-to-end',
        steps: narrativeStepsForSlice(ujId, slice, opts?.triggerHint),
        featIds: slice.map((f) => f.featId),
        approved: false,
      }),
    );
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
    if (!looksLikeMetrics) return normalizeUserJourney(j);
    return normalizeUserJourney({
      ...j,
      ahaOutcome: 'Persona finishes the core job and sees a clear, trustworthy result',
    });
  });
}

export function createBlankJourney(
  existing: UserJourney[],
  opts?: { personaHint?: string; featIds?: string[] },
): UserJourney {
  const ujId = nextUjId(existing);
  return normalizeUserJourney({
    ujId,
    persona: opts?.personaHint || '',
    trigger: '',
    ahaOutcome: '',
    steps: [{ stepId: `${ujId}-S1`, label: 'First step' }],
    featIds: opts?.featIds || [],
    approved: false,
  });
}

/** Gate: every Must-Have must be tagged on a journey before leaving Draft journeys. */
export function validateJourneysBeforeShortlist(
  features: FeatureCandidate[],
  journeys: UserJourney[],
): string | null {
  if (!journeys.length) return 'Add at least one user journey before shortlisting features';
  const missing = missingMustHaveFeatIds(features, journeys);
  if (!missing.length) return null;
  return `Missing Must-Have coverage: ${missing.join(', ')}. Tag them on journey feature chips, or add another journey.`;
}
