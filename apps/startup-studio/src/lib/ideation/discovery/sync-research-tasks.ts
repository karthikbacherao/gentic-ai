import type { BacklogDraft, DiscoveryTask } from '@/lib/ideation/artifacts/backlog-schema';

function taskStatusForJob(jobStatus: string | undefined): DiscoveryTask['status'] | null {
  if (jobStatus === 'succeeded') return 'done';
  if (jobStatus === 'failed' || jobStatus === 'cancelled') return 'failed';
  if (
    jobStatus === 'running' ||
    jobStatus === 'extracting' ||
    jobStatus === 'queued' ||
    jobStatus === 'awaiting_approval'
  ) {
    return 'in_progress';
  }
  return null;
}

/** Keep discovery task-table rows aligned with IdeationResearchJob status. */
export function syncTasksForJob(
  draft: BacklogDraft,
  jobId: string,
  jobStatus: string | undefined,
): { draft: BacklogDraft; changed: boolean } {
  const nextStatus = taskStatusForJob(jobStatus);
  if (!nextStatus) return { draft, changed: false };

  let changed = false;
  let tasks = (draft.tasks || []).map((task) => {
    if (task.jobId !== jobId) return task;
    if (task.status === nextStatus) return task;
    changed = true;
    return { ...task, status: nextStatus, jobId };
  });

  // Heal race: job finished but only one research row is still in_progress without jobId.
  if (!changed && (nextStatus === 'done' || nextStatus === 'failed')) {
    const inFlight = tasks.filter(
      (task) => task.kind === 'research' && task.status === 'in_progress' && !task.jobId,
    );
    if (inFlight.length === 1) {
      changed = true;
      tasks = tasks.map((task) =>
        task.id === inFlight[0].id ? { ...task, status: nextStatus, jobId } : task,
      );
    }
  }

  // Heal stuck in_progress rows that already reference this completed job.
  if (!changed && (nextStatus === 'done' || nextStatus === 'failed')) {
    const stuck = tasks.filter(
      (task) => task.jobId === jobId && task.status === 'in_progress',
    );
    if (stuck.length) {
      changed = true;
      tasks = tasks.map((task) =>
        task.jobId === jobId ? { ...task, status: nextStatus } : task,
      );
    }
  }

  return { draft: changed ? { ...draft, tasks } : draft, changed };
}
