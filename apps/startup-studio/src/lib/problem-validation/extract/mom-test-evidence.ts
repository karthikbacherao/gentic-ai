import type { MomTestEvidenceFields } from '@/lib/problem-validation/artifacts/board-schema';

const MONEY_RE = /\$\s?([\d,]+(?:\.\d+)?)/;
const HOURS_RE = /(\d+(?:\.\d+)?)\s*(?:hrs?|hours?)/i;

/**
 * Stub Mom Test evidence extract from interview notes/transcript text.
 * Uses heuristics; swap to Gemini via LAUNCHOS_VALIDATION_EXTRACT_PROVIDER later.
 */
export function extractMomTestEvidenceStub(input: {
  sourceText: string;
  segmentId?: string;
}): MomTestEvidenceFields {
  const text = input.sourceText.trim();
  const lines = text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const moneyMatch = text.match(MONEY_RE);
  const hoursMatch = text.match(HOURS_RE);
  const hardCostUsd = moneyMatch ? Number(moneyMatch[1].replace(/,/g, '')) : undefined;
  const hardHours = hoursMatch ? Number(hoursMatch[1]) : undefined;

  const quoteLine =
    lines.find((l) => l.includes('"') || l.toLowerCase().includes('said')) ||
    lines.find((l) => l.length > 40) ||
    lines[0] ||
    'No verbatim quote captured';

  const toolHints = [
    'Excel',
    'spreadsheet',
    'Yardi',
    'MRI',
    'Salesforce',
    'Notion',
    'Google Sheets',
    'PDF',
    'paralegal',
    'BPO',
    'Upwork',
  ];
  const foundTools = toolHints.filter((t) => text.toLowerCase().includes(t.toLowerCase()));
  const workaroundTools = foundTools.length
    ? foundTools.join(', ')
    : 'Status-quo tools / manual process (unspecified)';

  const pitchLeakageHints: string[] = [];
  const banned = [
    'would you buy',
    'what if our',
    'how much would you pay',
    'our ai',
    'our product',
  ];
  for (const phrase of banned) {
    if (text.toLowerCase().includes(phrase)) {
      pitchLeakageHints.push(`Possible pitch/hypothetical language: "${phrase}"`);
    }
  }

  const strongSignals =
    hardCostUsd != null ||
    hardHours != null ||
    /last (week|month|quarter|time|deal|cycle)/i.test(text);
  const weakSignals = /sounds cool|definitely buy|let me know when/i.test(text);

  let icpFit: MomTestEvidenceFields['icpFit'] = 'weak';
  if (weakSignals && !strongSignals) icpFit = 'invalid';
  else if (strongSignals && (hardCostUsd != null || hardHours != null)) icpFit = 'strong';
  else if (/not really|no budget|junior handles/i.test(text)) icpFit = 'disqualified';

  const meetingSummary =
    lines.slice(0, 3).join(' ') ||
    `Interview notes for ${input.segmentId || 'segment'} (${text.length} chars).`;

  const verifiablePastAction =
    lines.find((l) => /paid|spent|hired|used|built|manual|exported|uploaded/i.test(l)) ||
    lines[1] ||
    meetingSummary;

  const keyInsights =
    lines.find((l) => /pain|cost|delay|rework|workaround|manual/i.test(l)) ||
    lines[0] ||
    meetingSummary;

  return {
    meetingSummary: meetingSummary.slice(0, 800),
    keyInsights: keyInsights.slice(0, 400),
    verifiablePastAction: verifiablePastAction.slice(0, 800),
    hardCostNotes:
      hardCostUsd != null || hardHours != null
        ? [
            hardCostUsd != null ? `$${hardCostUsd}` : null,
            hardHours != null ? `${hardHours} hrs` : null,
          ]
            .filter(Boolean)
            .join(' · ')
        : undefined,
    hardCostUsd,
    hardHours,
    workaroundTools,
    verbatimQuote: quoteLine.replace(/^["']|["']$/g, '').slice(0, 500),
    icpFit,
    pitchLeakageHints,
  };
}

export function runMomTestExtract(input: {
  sourceText: string;
  segmentId?: string;
}): { draft: MomTestEvidenceFields; model: string } {
  const provider = (process.env.LAUNCHOS_VALIDATION_EXTRACT_PROVIDER || 'stub').toLowerCase();
  // MVP: stub only (gemini path can wrap same schema later)
  const draft = extractMomTestEvidenceStub(input);
  return { draft, model: provider === 'gemini' ? 'stub-fallback' : 'stub' };
}
