import type { ResearchProvider, ResearchReport } from '@/lib/ideation/research/types';

const STUB_REPORT: ResearchReport = {
  markdown: `# Stub market research report

## Executive summary
Deterministic fixture used when live research credentials are unavailable.

## Candidate problem opportunities
1. **Manual reconciliation across three ops tools** — Mid-market ops leads spend ~6 hours/week copy-pasting between CRM and billing. Evidence: forum threads and review snippets. Budget signal: existing spreadsheet contractors.
2. **Renewal risk hidden in shared inboxes** — CSMs miss churn signals until renewal week. Evidence: competitor review complaints about alerting gaps.
3. **Compliance checklist sprawl** — Teams track policy attestations in Docs + Sheets with no audit trail. Evidence: regulatory deadline chatter.
4. **Vendor onboarding packet chaos** — Procurement asks for the same security questionnaire repeatedly. Evidence: community posts about SOC2 questionnaire fatigue.
5. **Field-note → ticket translation loss** — Domain experts capture pain in notebooks; engineering never sees structured demand. Evidence: founder peer notes pattern.

## Citations
- https://example.com/reviews/stub-1
- https://example.com/forum/stub-2
`,
  citations: [
    { title: 'Stub review cluster', url: 'https://example.com/reviews/stub-1' },
    { title: 'Stub community thread', url: 'https://example.com/forum/stub-2' },
  ],
  providerMeta: { stub: true },
};

const jobs = new Map<
  string,
  { status: 'in_progress' | 'completed' | 'failed'; report?: ResearchReport; planText?: string }
>();

export const stubResearchProvider: ResearchProvider = {
  id: 'stub',
  capabilities() {
    return {
      supportsPlanning: true,
      supportsStreamingThoughts: false,
      supportsFollowUp: false,
      typicalDurationHintSec: 2,
    };
  },
  async startPlan({ jobId }) {
    const externalId = `stub_plan_${jobId}`;
    jobs.set(externalId, {
      status: 'in_progress',
      planText:
        '1) Mine competitor reviews\n2) Scan operator communities\n3) Summarize recurring workflow pains inside the boundary',
    });
    // Instantly "ready" for approval
    jobs.set(externalId, {
      status: 'completed',
      planText:
        '1) Mine competitor reviews\n2) Scan operator communities\n3) Summarize recurring workflow pains inside the boundary',
    });
    return { externalId };
  },
  async refinePlan({ externalId, feedback }) {
    const current = jobs.get(externalId);
    const planText = `${current?.planText || 'Base plan'}\n\nFounder feedback applied: ${feedback}`;
    jobs.set(externalId, { status: 'completed', planText });
    return { planText };
  },
  async approveAndRun({ jobId, externalId }) {
    const runId = `stub_run_${jobId}`;
    jobs.set(runId, { status: 'in_progress' });
    jobs.set(externalId, { ...(jobs.get(externalId) || { status: 'completed' }), status: 'completed' });
    jobs.set(runId, { status: 'completed', report: STUB_REPORT });
  },
  async startRun({ jobId }) {
    const externalId = `stub_run_${jobId}`;
    jobs.set(externalId, { status: 'in_progress' });
    // Complete synchronously for tests/CI
    jobs.set(externalId, { status: 'completed', report: STUB_REPORT });
    return { externalId };
  },
  async getStatus({ externalId }) {
    const row = jobs.get(externalId);
    if (!row) return { status: 'failed', error: 'Unknown stub job' };
    return {
      status: row.status,
      planText: row.planText,
      report: row.report,
    };
  },
};
