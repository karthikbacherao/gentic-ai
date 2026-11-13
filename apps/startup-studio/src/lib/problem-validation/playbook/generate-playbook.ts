import type { Stage41IcpArtifact } from '@/lib/problem-validation/artifacts/icp-schema';
import type {
  DiscoveryExperiment,
  PlaybookDraft,
} from '@/lib/problem-validation/artifacts/playbook-schema';

function plannedLeadsForTarget(targetCalls: number, bookingRateMinPercent: number): number {
  const rate = Math.max(bookingRateMinPercent, 1) / 100;
  return Math.max(targetCalls * 8, Math.ceil(targetCalls / rate));
}

/**
 * Step 1 — Outreach Plan & Methodology for locked Top 5 ICPs.
 */
export function generateStubOutreachPlans(icp: Stage41IcpArtifact): PlaybookDraft {
  const experiments: DiscoveryExperiment[] = icp.prioritizedSegments.map((segment, index) => {
    const bookingRateMinPercent = [6, 5, 8, 7, 10][index] ?? 6;
    const replyRateMinPercent = [12, 10, 18, 15, 20][index] ?? 12;
    const openRateMinPercent = [45, 45, 55, 50, 55][index] ?? 45;
    const cadenceDays =
      index === 0 ? [1, 3, 7, 12] : index === 2 ? [1, 3, 7] : [1, 4, 8];
    const targetCalls = segment.targetInterviewQuota;
    const plannedLeadVolume = plannedLeadsForTarget(targetCalls, bookingRateMinPercent);
    const firstName = '[First Name]';
    const company = '[Company]';
    const channels = ['Cold Email', 'LinkedIn DM'];
    const customizedMessaging = `Research-only outreach: ask how ${segment.segmentName} handled ${segment.triggerProblem} last time — no pitch, no hypotheticals.`;

    return {
      experimentId: segment.experimentId,
      segmentId: segment.segmentId,
      segmentName: segment.segmentName,
      outreachMethodChannels: `${channels.join(' + ')} · cadence days ${cadenceDays.join('/')}`,
      conversionTargetMeasurement: `Target ${targetCalls} booked Mom Test calls · open ≥${openRateMinPercent}% · reply ≥${replyRateMinPercent}% · book ≥${bookingRateMinPercent}% of outreach.`,
      customizedMessaging,
      channels,
      outreachAngle: `Research benchmark on how ${segment.segmentName} handle: ${segment.triggerProblem}`,
      cadenceDays,
      plannedLeadVolume,
      funnelTargets: {
        openRateMinPercent,
        replyRateMinPercent,
        bookingRateMinPercent,
        targetCalls,
      },
      outreachScripts: [
        {
          touch: 1,
          channel: 'Cold Email',
          subject: `Quick question on ${company} workflow`,
          body: `Hi ${firstName} — I’m compiling an operational benchmark related to ${segment.triggerProblem}. Not selling anything—just interviewing ${segment.segmentName} leaders to document where teams still rely on ${segment.observablePriorBehavior}. Could I grab 15 minutes next week to learn how your team handled this the last time it came up?`,
        },
        {
          touch: 2,
          channel: 'LinkedIn DM',
          body: `Hi ${firstName} — following up on my note about how ${segment.segmentName} teams handle ${segment.triggerProblem}. Open to a short research chat? Purely learning — no pitch.`,
        },
      ],
    };
  });

  return {
    step: 'outreach',
    experiments,
    totalPlannedOutreachLeads: experiments.reduce((s, e) => s + e.plannedLeadVolume, 0),
    totalTargetInterviews: icp.totalTargetInterviews,
  };
}

/**
 * Step 2 — Mom Test questions + success measurement + evidence checklist.
 */
export function generateStubMomTestPlans(draft: PlaybookDraft): PlaybookDraft {
  const experiments = draft.experiments.map((exp) => {
    const label = exp.segmentName || exp.segmentId;
    return {
      ...exp,
      momTestQuestions: [
        `Walk me through the very last time your team dealt with this — who touched what, and how long did it take? (${label})`,
        `What did that process actually cost in internal hours or external invoices?`,
        `Tell me about the last time this caused a financial surprise, delay, or rework.`,
        `What tools or workarounds are glued together right now?`,
        `When did you last try to fix this — what happened?`,
      ],
      successfulInterviewMeasurement: `Pass only if: past-behavior story + quantified $/hrs or named tool failure + named workaround + network type recorded + talk-ratio ≤35% + no pitch. Capture alias, Exp ID, summary, insights, verifiable action, hard cost, ICP tag, artifact Y/N, quote, next step.`,
      evidenceChecklist: [
        'Exact hours spent (hrs)',
        'Exact external or internal $ cost',
        'Named past failure / delay anecdote',
        'Current workaround / tool named',
        'Workflow artifact requested (spreadsheet / PRD / invoice)',
      ],
    };
  });

  return {
    ...draft,
    step: 'mom_test',
    experiments,
  };
}

/** Full stub (outreach + Mom Test) — used by tests / one-shot callers. */
export function generateStubPlaybook(icp: Stage41IcpArtifact): PlaybookDraft {
  return generateStubMomTestPlans(generateStubOutreachPlans(icp));
}
