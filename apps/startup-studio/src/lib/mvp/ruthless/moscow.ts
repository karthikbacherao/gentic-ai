import type { FeatureCandidate } from '@/lib/mvp/artifacts/schemas';

type Moscow = FeatureCandidate['moscow'];

export function setMoscow(
  features: FeatureCandidate[],
  featId: string,
  moscow: Moscow,
): FeatureCandidate[] {
  return features.map((f) => {
    if (f.featId !== featId) return f;
    const scopeSignal =
      moscow === 'wont' ? 'cut' : moscow === 'must' ? 'keep' : f.scopeSignal === 'cut' ? 'challenge' : f.scopeSignal;
    return { ...f, moscow, scopeSignal };
  });
}

export function demoteOverBudget(
  features: FeatureCandidate[],
  maxDays: number,
): FeatureCandidate[] {
  let running = 0;
  const sorted = [...features].sort((a, b) => {
    const rank = (m: Moscow) =>
      m === 'must' ? 0 : m === 'should' ? 1 : m === 'could' ? 2 : 3;
    return rank(a.moscow) - rank(b.moscow) || a.effortDays - b.effortDays;
  });
  return sorted.map((f) => {
    if (f.moscow !== 'must' || f.targetRelease !== 'v1.0') return f;
    if (f.deliveryMode === 'concierge') return f;
    const cost = f.deliveryMode === 'hybrid' ? Math.ceil(f.effortDays * 0.5) : f.effortDays;
    if (running + cost <= maxDays) {
      running += cost;
      return f;
    }
    return { ...f, moscow: 'should' as const, scopeSignal: 'challenge' as const, targetRelease: 'v1.1' as const };
  });
}
