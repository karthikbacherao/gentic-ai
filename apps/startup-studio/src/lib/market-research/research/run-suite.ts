import { normalizeReportMarkdown } from '@/lib/ideation/research/extract-backlog';
import {
  createResearchJob,
  getResearchJob,
  updateResearchJob,
} from '@/lib/ideation/research/job-store';
import type { ResearchReport } from '@/lib/ideation/research/types';
import type { DossierDraft } from '@/lib/market-research/artifacts/dossier-schema';
import type { ResearchScopeLocked } from '@/lib/market-research/artifacts/scope-schema';
import { extractDossierFromReport } from '@/lib/market-research/research/extract-dossier';
import { buildMarketResearchBrief } from '@/lib/market-research/research/prompt-builder';
import { resolveMarketResearchProvider } from '@/lib/market-research/research/resolve-provider';
import { buildStubDossier } from '@/lib/market-research/research/stub-dossier';

export type MarketResearchJobPollResult = {
  job: NonNullable<Awaited<ReturnType<typeof getResearchJob>>>;
  dossier: DossierDraft | null;
};

function scopeFromJob(job: NonNullable<Awaited<ReturnType<typeof getResearchJob>>>): ResearchScopeLocked | null {
  const snap = job.taskSnapshot as { scope?: ResearchScopeLocked } | null;
  return snap?.scope || null;
}

function dossierFromMeta(job: NonNullable<Awaited<ReturnType<typeof getResearchJob>>>): DossierDraft | null {
  const meta = job.providerMeta as { extractedDossier?: DossierDraft } | null;
  return meta?.extractedDossier || null;
}

export async function startMarketResearchSuite(input: {
  tenantId: string;
  userId: string;
  scope: ResearchScopeLocked;
  depth?: 'standard' | 'deep';
}): Promise<{ jobId: string; providerId: string; status: string; dossier: DossierDraft | null }> {
  const provider = resolveMarketResearchProvider({ depth: input.depth });
  const briefPrompt = buildMarketResearchBrief(input.scope);

  const job = await createResearchJob({
    tenantId: input.tenantId,
    userId: input.userId,
    providerId: provider.id,
    taskSnapshot: {
      kind: 'market_research',
      track: 'combined',
      scope: input.scope,
    },
    researchBrief: briefPrompt,
    status: 'queued',
  });

  const { externalId } = await provider.startRun({
    jobId: job.id,
    brief: { prompt: briefPrompt },
  });
  await updateResearchJob({
    tenantId: input.tenantId,
    userId: input.userId,
    jobId: job.id,
    patch: { status: 'running', externalId },
  });

  const polled = await pollAndExtractDossier({
    tenantId: input.tenantId,
    userId: input.userId,
    jobId: job.id,
    externalId,
    scope: input.scope,
  });

  return {
    jobId: job.id,
    providerId: provider.id,
    status: polled.job.status,
    dossier: polled.dossier,
  };
}

export async function pollAndExtractDossier(input: {
  tenantId: string;
  userId: string;
  jobId: string;
  externalId: string;
  scope?: ResearchScopeLocked;
}): Promise<MarketResearchJobPollResult> {
  const provider = resolveMarketResearchProvider();
  const status = await provider.getStatus({ externalId: input.externalId });

  if (status.status === 'failed') {
    const job = await updateResearchJob({
      ...input,
      patch: { status: 'failed', error: status.error || 'Research failed' },
    });
    return { job: job!, dossier: null };
  }

  if (status.status === 'in_progress') {
    const job = await updateResearchJob({
      ...input,
      patch: { status: 'running', planText: status.planText || undefined },
    });
    return { job: job!, dossier: null };
  }

  const reportMarkdown = status.report?.markdown
    ? normalizeReportMarkdown(status.report.markdown)
    : undefined;
  const normalizedReport: ResearchReport | undefined = status.report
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

  const existing = await getResearchJob(input);
  const scope = input.scope || (existing ? scopeFromJob(existing) : null);
  if (!scope) {
    const job = await updateResearchJob({
      ...input,
      patch: { status: 'failed', error: 'Missing scope snapshot on research job' },
    });
    return { job: job!, dossier: null };
  }

  const useStub =
    provider.id === 'stub' ||
    Boolean((normalizedReport?.providerMeta as { stub?: boolean } | undefined)?.stub);

  const extractResult = useStub
    ? {
        dossier: buildStubDossier(scope),
        method: 'stub' as const,
        model: null as string | null,
      }
    : await extractDossierFromReport(normalizedReport || { markdown: '', citations: [] }, scope);

  const dossier: DossierDraft = {
    ...extractResult.dossier,
    researchJobIds: [input.jobId],
  };

  const job = await updateResearchJob({
    ...input,
    patch: {
      status: 'succeeded',
      reportCitations: normalizedReport?.citations,
      providerMeta: {
        ...(normalizedReport?.providerMeta || {}),
        extractMethod: extractResult.method,
        extractModel: extractResult.model,
        extractError: extractResult.error || null,
        extractedDossier: dossier,
        overallConfidencePct: dossier.overallConfidencePct ?? null,
      },
    },
  });

  return { job: job!, dossier };
}

export async function refreshMarketResearchJob(input: {
  tenantId: string;
  userId: string;
  jobId: string;
  forceExtract?: boolean;
}): Promise<MarketResearchJobPollResult> {
  const job = await getResearchJob(input);
  if (!job) throw new Error('Research job not found');
  if (!job.externalId) {
    return { job, dossier: dossierFromMeta(job) };
  }

  if (job.status === 'succeeded' && job.reportText) {
    const existing = dossierFromMeta(job);
    if (existing && !input.forceExtract) {
      return { job, dossier: existing };
    }

    const scope = scopeFromJob(job);
    if (!scope) return { job, dossier: existing };

    await updateResearchJob({
      ...input,
      patch: { status: 'extracting' },
    });

    const provider = resolveMarketResearchProvider();
    const useStub = provider.id === 'stub';
    const markdown = normalizeReportMarkdown(job.reportText);
    const extractResult = useStub
      ? {
          dossier: buildStubDossier(scope),
          method: 'stub' as const,
          model: null as string | null,
        }
      : await extractDossierFromReport(
          {
            markdown,
            citations: Array.isArray(job.reportCitations)
              ? (job.reportCitations as Array<{ url?: string; title?: string }>)
              : [],
          },
          scope,
        );

    const dossier: DossierDraft = {
      ...extractResult.dossier,
      researchJobIds: [input.jobId],
    };

    const refreshed = await updateResearchJob({
      ...input,
      patch: {
        status: 'succeeded',
        reportText: markdown,
        providerMeta: {
          ...((job.providerMeta as Record<string, unknown> | null) || {}),
          extractMethod: extractResult.method,
          extractModel: extractResult.model,
          extractError: extractResult.error || null,
          extractedDossier: dossier,
          overallConfidencePct: dossier.overallConfidencePct ?? null,
          forceExtract: Boolean(input.forceExtract),
        },
      },
    });
    return { job: refreshed || job, dossier };
  }

  return pollAndExtractDossier({
    tenantId: input.tenantId,
    userId: input.userId,
    jobId: input.jobId,
    externalId: job.externalId,
  });
}
