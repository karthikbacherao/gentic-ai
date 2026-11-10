import {
  mindsetArchetypeLabels,
  mindsetGuardrailMap,
} from '@/cms/founder-fit';
import type { Stage2MindsetComplete } from '@/lib/founder-fit/artifacts/stage2-schema';

export type ArchetypeVectorKey = keyof typeof mindsetArchetypeLabels;

export type ArchetypeScoreResult = {
  vectors: Record<ArchetypeVectorKey, number>;
  primary: ArchetypeVectorKey;
  secondary: ArchetypeVectorKey;
  primaryLabel: string;
  secondaryLabel: string;
  biases: string[];
  guardrails: Array<{ id: string; label: string; bias: string }>;
  diagnosticSummary: string;
};

type WeightMap = Partial<Record<ArchetypeVectorKey, number>>;

const ANCHOR_WEIGHTS: Record<string, Record<string, WeightMap>> = {
  spark: {
    build_tech: { tech_driven: 3 },
    solve_domain: { domain_driven: 3 },
    win_market: { gtm_driven: 3 },
    ride_wave: { trend_driven: 3 },
    mission: { mission_driven: 3 },
  },
  pivotPersist: {
    persist_hard: { mission_driven: 1, domain_driven: 1 },
    pivot_fast: { gtm_driven: 1, trend_driven: 1 },
    iterate_narrow: { tech_driven: 0.5, gtm_driven: 0.5 },
  },
  speedPerfection: {
    ship_ugly: { gtm_driven: 1.5, trend_driven: 0.5 },
    craft_first: { tech_driven: 1.5, mission_driven: 0.5 },
    balanced: { domain_driven: 1, gtm_driven: 0.5 },
  },
  allocation50k: {
    build_product: { tech_driven: 2 },
    buy_distribution: { gtm_driven: 2 },
    domain_access: { domain_driven: 2 },
    runway: { mission_driven: 1, trend_driven: 1 },
  },
  defensibilityLocus: {
    tech_moat: { tech_driven: 2 },
    domain_data: { domain_driven: 2 },
    brand_network: { gtm_driven: 1.5, mission_driven: 0.5 },
    speed_ops: { gtm_driven: 1, trend_driven: 1 },
  },
};

const PROBE_WEIGHTS: Record<string, WeightMap> = {
  zero_income_resilience: { mission_driven: 1, domain_driven: 0.5 },
  solution_first_bias: { tech_driven: 1.5 },
  architecture_over_customer: { tech_driven: 1.5 },
  n1_employer_bias: { domain_driven: 1.5 },
  corporate_vs_startup_speed: { domain_driven: 1, gtm_driven: 0.5 },
  scope_compression: { gtm_driven: 1, mission_driven: 0.5 },
  gatekeeper_receptivity: { mission_driven: 1, gtm_driven: 0.5 },
  distribution_wedge: { gtm_driven: 1.5 },
};

function emptyVectors(): Record<ArchetypeVectorKey, number> {
  return {
    tech_driven: 0,
    domain_driven: 0,
    gtm_driven: 0,
    trend_driven: 0,
    mission_driven: 0,
  };
}

function addWeights(
  target: Record<ArchetypeVectorKey, number>,
  weights?: WeightMap,
  scale = 1,
) {
  if (!weights) return;
  for (const [key, value] of Object.entries(weights) as Array<[ArchetypeVectorKey, number]>) {
    target[key] += value * scale;
  }
}

function normalize(vectors: Record<ArchetypeVectorKey, number>): Record<ArchetypeVectorKey, number> {
  const sum = Object.values(vectors).reduce((acc, n) => acc + n, 0) || 1;
  const next = emptyVectors();
  for (const key of Object.keys(next) as ArchetypeVectorKey[]) {
    next[key] = Number((vectors[key] / sum).toFixed(4));
  }
  // Fix floating remainder on largest key so sum ≈ 1
  const keys = Object.keys(next) as ArchetypeVectorKey[];
  const largest = keys.reduce((a, b) => (next[a] >= next[b] ? a : b));
  const drift = Number(
    (1 - keys.reduce((acc, key) => acc + next[key], 0)).toFixed(4),
  );
  next[largest] = Number((next[largest] + drift).toFixed(4));
  return next;
}

/** Deterministic archetype scorer from Stage 2 anchors + probes. */
export function scoreArchetype(input: Stage2MindsetComplete): ArchetypeScoreResult {
  const raw = emptyVectors();
  const a = input.anchors;

  addWeights(raw, ANCHOR_WEIGHTS.spark[a.spark]);
  addWeights(raw, ANCHOR_WEIGHTS.pivotPersist[a.pivotPersist]);
  addWeights(raw, ANCHOR_WEIGHTS.speedPerfection[a.speedPerfection]);
  addWeights(raw, ANCHOR_WEIGHTS.allocation50k[a.allocation50k]);
  addWeights(raw, ANCHOR_WEIGHTS.defensibilityLocus[a.defensibilityLocus]);

  for (const answer of input.probeAnswers) {
    // Longer reflective answers slightly amplify the probe theme weight.
    const scale = Math.min(1.5, 0.75 + answer.answer.trim().length / 400);
    addWeights(raw, PROBE_WEIGHTS[answer.probeId], scale);
  }

  const vectors = normalize(raw);
  const ranked = (Object.keys(vectors) as ArchetypeVectorKey[]).sort(
    (x, y) => vectors[y] - vectors[x],
  );
  const primary = ranked[0];
  const secondary = ranked[1];
  const guardrails = mindsetGuardrailMap[primary];
  const biases = [...new Set(guardrails.map((g) => g.bias))];

  return {
    vectors,
    primary,
    secondary,
    primaryLabel: mindsetArchetypeLabels[primary],
    secondaryLabel: mindsetArchetypeLabels[secondary],
    biases,
    guardrails,
    diagnosticSummary: `Primary ${mindsetArchetypeLabels[primary]} (${Math.round(vectors[primary] * 100)}%) with secondary ${mindsetArchetypeLabels[secondary]} (${Math.round(vectors[secondary] * 100)}%). Guardrails attached to counter ${biases.join(', ').toLowerCase()}.`,
  };
}
