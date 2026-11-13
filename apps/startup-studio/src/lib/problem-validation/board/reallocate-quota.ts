import type { FunnelMetrics } from '@/lib/problem-validation/artifacts/board-schema';

/**
 * When an experiment is killed, distribute its remaining interview quota
 * across non-killed experiments proportional to their current open quotas.
 */
export function reallocateQuotaAfterKill(
  funnelByExperiment: FunnelMetrics[],
  killedExperimentId: FunnelMetrics['experimentId'],
): FunnelMetrics[] {
  const rows = funnelByExperiment.map((row) => ({ ...row }));
  const killed = rows.find((row) => row.experimentId === killedExperimentId);
  if (!killed) return rows;

  const remaining = Math.max(
    0,
    (killed.targetInterviewQuota ?? 0) - (killed.callsHeld ?? 0),
  );
  killed.decision = 'kill_pivot';
  killed.targetInterviewQuota = killed.callsHeld ?? 0;

  if (remaining <= 0) return rows;

  const active = rows.filter(
    (row) => row.experimentId !== killedExperimentId && row.decision !== 'kill_pivot',
  );
  if (active.length === 0) return rows;

  const weights = active.map((row) => {
    const open = Math.max(0, (row.targetInterviewQuota ?? 0) - (row.callsHeld ?? 0));
    return open > 0 ? open : 1;
  });
  const weightSum = weights.reduce((a, b) => a + b, 0);

  let distributed = 0;
  active.forEach((row, index) => {
    const share =
      index === active.length - 1
        ? remaining - distributed
        : Math.floor((remaining * weights[index]) / weightSum);
    distributed += share;
    row.targetInterviewQuota = (row.targetInterviewQuota ?? 0) + share;
  });

  return rows;
}
