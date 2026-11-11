import type { ResearchRunConfig } from '@/lib/ideation/artifacts/backlog-schema';
import type { OpportunityGridSpec } from '@/lib/ideation/artifacts/boundary-schema';
import { extractIdeasFromReport, mergeIdeas } from '@/lib/ideation/research/extract-backlog';
import {
  createResearchJob,
  getResearchJob,
  updateResearchJob,
} from '@/lib/ideation/research/job-store';
import { buildResearchBrief } from '@/lib/ideation/research/prompt-builder';
import { resolveResearchProvider } from '@/lib/ideation/research/resolve-provider';
import type { ProblemIdea } from '@/lib/ideation/artifacts/backlog-schema';

export async function startResearchSuite(input: {
  tenantId: string;
  userId: string;
  grid: OpportunityGridSpec;
  frameworkId: string;
  frameworkLabel: string;
  config: ResearchRunConfig;
}): Promise<{ jobId: string; providerId: string; status: string }> {
  const provider = resolveResearchProvider({ depth: input.config.depth });
  const brief = {
    prompt: buildResearchBrief({
      grid: input.grid,
      frameworkId: input.frameworkId,
      frameworkLabel: input.frameworkLabel,
      config: input.config,
    }),
  };

  const job = await createResearchJob({
    tenantId: input.tenantId,
    userId: input.userId,
    providerId: provider.id,
    taskSnapshot: input.config,
    researchBrief: brief.prompt,
    status: 'queued',
  });

  const wantsPlan =
    input.config.collaborativePlanning && provider.capabilities().supportsPlanning;

  if (wantsPlan && provider.startPlan) {
    const { externalId } = await provider.startPlan({ jobId: job.id, brief });
    await updateResearchJob({
      tenantId: input.tenantId,
      userId: input.userId,
      jobId: job.id,
      patch: { status: 'awaiting_approval', externalId, parentExternalId: externalId },
    });
    const status = await provider.getStatus({ externalId });
    if (status.planText) {
      await updateResearchJob({
        tenantId: input.tenantId,
        userId: input.userId,
        jobId: job.id,
        patch: { planText: status.planText },
      });
    }
  } else {
    const { externalId } = await provider.startRun({ jobId: job.id, brief });
    await updateResearchJob({
      tenantId: input.tenantId,
      userId: input.userId,
      jobId: job.id,
      patch: { status: 'running', externalId },
    });
    await pollAndExtract({
      tenantId: input.tenantId,
      userId: input.userId,
      jobId: job.id,
      externalId,
    });
  }

  const latest = await getResearchJob({
    tenantId: input.tenantId,
    userId: input.userId,
    jobId: job.id,
  });
  return {
    jobId: job.id,
    providerId: provider.id,
    status: latest?.status || job.status,
  };
}

export async function approveResearchPlan(input: {
  tenantId: string;
  userId: string;
  jobId: string;
  approvalMessage?: string;
}): Promise<IdeationJobPollResult> {
  const job = await getResearchJob(input);
  if (!job?.externalId) throw new Error('Research job not found');
  const provider = resolveResearchProvider();
  if (provider.approveAndRun) {
    await provider.approveAndRun({
      jobId: job.id,
      externalId: job.externalId,
      approvalMessage: input.approvalMessage,
    });
  } else {
    const { externalId } = await provider.startRun({
      jobId: job.id,
      brief: { prompt: job.researchBrief },
    });
    await updateResearchJob({
      ...input,
      patch: { externalId, status: 'running' },
    });
    return pollAndExtract({ ...input, externalId });
  }
  await updateResearchJob({ ...input, patch: { status: 'running' } });
  return pollAndExtract({ ...input, externalId: job.externalId });
}

export type IdeationJobPollResult = {
  job: NonNullable<Awaited<ReturnType<typeof getResearchJob>>>;
  extractedIdeas: ProblemIdea[];
};

export async function pollAndExtract(input: {
  tenantId: string;
  userId: string;
  jobId: string;
  externalId: string;
}): Promise<IdeationJobPollResult> {
  const provider = resolveResearchProvider();
  const status = await provider.getStatus({ externalId: input.externalId });

  if (status.status === 'failed') {
    const job = await updateResearchJob({
      ...input,
      patch: { status: 'failed', error: status.error || 'Research failed' },
    });
    return { job: job!, extractedIdeas: [] };
  }

  if (status.status === 'in_progress') {
    const job = await updateResearchJob({
      ...input,
      patch: {
        status: 'running',
        planText: status.planText || undefined,
      },
    });
    return { job: job!, extractedIdeas: [] };
  }

  await updateResearchJob({
    ...input,
    patch: {
      status: 'extracting',
      reportText: status.report?.markdown,
      reportCitations: status.report?.citations,
      providerMeta: status.report?.providerMeta,
      planText: status.planText || undefined,
    },
  });

  const extractedIdeas = status.report ? extractIdeasFromReport(status.report) : [];
  const job = await updateResearchJob({
    ...input,
    patch: {
      status: 'succeeded',
      extractedIdeaIds: extractedIdeas.map((i) => i.id),
    },
  });

  return { job: job!, extractedIdeas };
}

export async function refreshResearchJob(input: {
  tenantId: string;
  userId: string;
  jobId: string;
  existingIdeas?: ProblemIdea[];
}): Promise<IdeationJobPollResult & { mergedIdeas: ProblemIdea[] }> {
  const job = await getResearchJob(input);
  if (!job) throw new Error('Research job not found');
  if (!job.externalId) {
    return { job, extractedIdeas: [], mergedIdeas: input.existingIdeas || [] };
  }
  if (job.status === 'succeeded' && job.reportText) {
    const extractedIdeas = extractIdeasFromReport({
      markdown: job.reportText,
      citations: Array.isArray(job.reportCitations)
        ? (job.reportCitations as Array<{ url?: string }>)
        : [],
    });
    return {
      job,
      extractedIdeas,
      mergedIdeas: mergeIdeas(input.existingIdeas || [], extractedIdeas),
    };
  }
  const polled = await pollAndExtract({
    tenantId: input.tenantId,
    userId: input.userId,
    jobId: input.jobId,
    externalId: job.externalId,
  });
  return {
    ...polled,
    mergedIdeas: mergeIdeas(input.existingIdeas || [], polled.extractedIdeas),
  };
}
