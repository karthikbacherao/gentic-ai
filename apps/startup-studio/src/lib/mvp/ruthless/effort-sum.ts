import { daysToCredits } from '@/lib/mvp/budget/credits';

export type EffortFeature = {
  moscow: string;
  targetRelease: string;
  deliveryMode: string;
  effortDays: number;
};

export function engDaysTowardBudget(f: EffortFeature): number {
  if (f.moscow !== 'must' || f.targetRelease !== 'v1.0') return 0;
  if (f.deliveryMode === 'concierge') return 0;
  if (f.deliveryMode === 'hybrid') return Math.ceil(f.effortDays * 0.5);
  return f.effortDays;
}

export function sumMustHaveSoftwareDays(features: EffortFeature[]): number {
  return features.reduce((sum, f) => sum + engDaysTowardBudget(f), 0);
}

export function sumMustHaveSoftwareCredits(features: EffortFeature[]): number {
  return daysToCredits(sumMustHaveSoftwareDays(features));
}

export function sumMustHaveConciergeDays(features: EffortFeature[]): number {
  return features.reduce((sum, f) => {
    if (f.moscow !== 'must' || f.targetRelease !== 'v1.0') return sum;
    if (f.deliveryMode === 'concierge') return sum + f.effortDays;
    if (f.deliveryMode === 'hybrid') return sum + Math.floor(f.effortDays * 0.5);
    return sum;
  }, 0);
}
