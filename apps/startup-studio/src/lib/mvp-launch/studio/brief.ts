import { createHash } from 'crypto';
import type { HomepageCopyDraft } from '@/lib/mvp-launch/artifacts/schemas';
import type { Phase71IngestPack } from '@/lib/mvp-launch/ingest/phase71-ingest';

export function buildMvpBriefHash(input: {
  homepage: HomepageCopyDraft;
  ingest: Phase71IngestPack;
  /** Bust Studio idempotency on Reset & restart so a new MVP app is created. */
  rebuildNonce?: string;
}): string {
  const payload = JSON.stringify({
    releaseName: input.homepage.releaseName,
    sections: input.homepage.sections.map((s) => ({
      kind: s.kind,
      headline: s.headline,
      body: s.body,
      ctaLabel: s.ctaLabel,
    })),
    features: input.ingest.features.map((f) => f.featId),
    journeys: input.ingest.journeys.map((j) => j.ujId),
    prdLen: input.ingest.prdMarkdown?.length || 0,
    rebuildNonce: input.rebuildNonce || undefined,
  });
  return createHash('sha256').update(payload).digest('hex').slice(0, 32);
}

export function buildPrdMarkdownForStudio(
  ingest: Phase71IngestPack,
  homepage: HomepageCopyDraft,
): string {
  if (ingest.prdMarkdown?.trim()) {
    return `${ingest.prdMarkdown.trim()}\n\n## Approved homepage sections\n\n${homepage.sections
      .map((s) => `### ${s.kind}: ${s.headline}\n\n${s.body}`)
      .join('\n\n')}`;
  }
  return `# ${homepage.releaseName} — MVP PRD

## Wedge
${ingest.wedgeStatement || 'See LaunchOS Phase 7.1'}

## Must-Haves
${ingest.features
  .filter((f) => f.moscow === 'must')
  .map((f) => `- ${f.featId}: ${f.name} — ${f.valueSummary}`)
  .join('\n')}

## Journeys
${ingest.journeys
  .map((j) => `- ${j.ujId} (${j.persona}): ${j.ahaOutcome}`)
  .join('\n')}

## Homepage
${homepage.sections.map((s) => `### ${s.kind}: ${s.headline}\n${s.body}`).join('\n\n')}
`;
}
