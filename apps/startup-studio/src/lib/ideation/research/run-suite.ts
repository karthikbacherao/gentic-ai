import type { ResearchRunConfig } from '@/lib/ideation/artifacts/backlog-schema';
import type { OpportunityGridSpec } from '@/lib/ideation/artifacts/boundary-schema';
import { mergeIdeas, normalizeReportMarkdown } from '@/lib/ideation/research/extract-backlog';
import { extractIdeasFromReportWithModel } from '@/lib/ideation/research/extract-ideas-llm';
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

  const reportMarkdown = status.report?.markdown
    ? normalizeReportMarkdown(status.report.markdown)
    : undefined;
  const normalizedReport = status.report
    ? { ...status.report, markdown: reportMarkdown || status.report.markdown }
    : undefined;

  await updateResearchJob({
    ...input,
    patch: {
      status: 'extracting',
      reportText: reportMarkdown,
      reportCitations: normalizedReport?.citations,
      providerMeta: normalizedReport?.providerMeta,
      planText: reportMarkdown || status.planText || undefined,
    },
  });

  const extractResult = normalizedReport
    ? await extractIdeasFromReportWithModel(normalizedReport)
    : {
        ideas: [] as ProblemIdea[],
        method: 'deterministic' as const,
        model: null,
        citations: [] as Array<{
          title?: string;
          url?: string;
          note?: string;
          institution?: string;
          fromExtract: boolean;
        }>,
      };
  const extractedIdeas = extractResult.ideas;
  const structuredCitations =
    'citations' in extractResult && Array.isArray(extractResult.citations)
      ? extractResult.citations
      : normalizedReport?.citations || [];
  const job = await updateResearchJob({
    ...input,
    patch: {
      status: 'succeeded',
      /** Prefer structured extract citations over provisional markdown regex. */
      reportCitations: structuredCitations,
      extractedIdeaIds: extractedIdeas.map((i) => i.id),
      providerMeta: {
        ...(normalizedReport?.providerMeta || {}),
        extractMethod: extractResult.method,
        extractModel: extractResult.model,
        extractError: extractResult.error || null,
        opportunityCount: extractResult.rawJson?.opportunities?.length ?? extractedIdeas.length,
        citationsFromExtract: structuredCitations.some(
          (c) => 'fromExtract' in c && Boolean((c as { fromExtract?: boolean }).fromExtract),
        ),
      },
    },
  });

  return { job: job!, extractedIdeas };
}

export async function refreshResearchJob(input: {
  tenantId: string;
  userId: string;
  jobId: string;
  existingIdeas?: ProblemIdea[];
  /** Re-run LLM/deterministic extract even when the job already succeeded. */
  forceExtract?: boolean;
}): Promise<IdeationJobPollResult & { mergedIdeas: ProblemIdea[] }> {
  const job = await getResearchJob(input);
  if (!job) throw new Error('Research job not found');
  if (!job.externalId) {
    return { job, extractedIdeas: [], mergedIdeas: input.existingIdeas || [] };
  }
  if (job.status === 'succeeded' && job.reportText) {
    const markdown = normalizeReportMarkdown(job.reportText);
    if (markdown && markdown !== job.reportText) {
      await updateResearchJob({
        tenantId: input.tenantId,
        userId: input.userId,
        jobId: input.jobId,
        patch: { reportText: markdown, planText: markdown },
      });
    }

    const alreadyExtracted =
      Array.isArray(job.extractedIdeaIds) && job.extractedIdeaIds.length > 0;
    if (alreadyExtracted && !input.forceExtract) {
      const refreshedJob = (await getResearchJob(input)) || job;
      return {
        job: refreshedJob,
        extractedIdeas: [],
        mergedIdeas: input.existingIdeas || [],
      };
    }

    await updateResearchJob({
      tenantId: input.tenantId,
      userId: input.userId,
      jobId: input.jobId,
      patch: { status: 'extracting' },
    });

    const extractResult = await extractIdeasFromReportWithModel({
      markdown,
      citations: Array.isArray(job.reportCitations)
        ? (job.reportCitations as Array<{ url?: string; title?: string; note?: string }>)
        : [],
    });
    const extractedIdeas = extractResult.ideas;
    const refreshedJob = await updateResearchJob({
      tenantId: input.tenantId,
      userId: input.userId,
      jobId: input.jobId,
      patch: {
        status: 'succeeded',
        reportText: markdown,
        reportCitations: extractResult.citations,
        extractedIdeaIds: extractedIdeas.map((i) => i.id),
        providerMeta: {
          ...((job.providerMeta as Record<string, unknown> | null) || {}),
          extractMethod: extractResult.method,
          extractModel: extractResult.model,
          extractError: extractResult.error || null,
          opportunityCount: extractResult.rawJson?.opportunities?.length ?? extractedIdeas.length,
          citationsFromExtract: extractResult.citations.some((c) => c.fromExtract),
          forceExtract: Boolean(input.forceExtract),
        },
      },
    });
    return {
      job: refreshedJob || job,
      extractedIdeas,
      mergedIdeas: mergeIdeas(input.existingIdeas || [], extractedIdeas, {
        replaceResearch: Boolean(input.forceExtract),
      }),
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
