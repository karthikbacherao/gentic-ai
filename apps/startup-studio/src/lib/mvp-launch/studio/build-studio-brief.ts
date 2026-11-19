import type { HomepageCopyDraft } from '@/lib/mvp-launch/artifacts/schemas';
import type { Phase71IngestPack } from '@/lib/mvp-launch/ingest/phase71-ingest';
import {
  buildMvpBriefHash,
  buildPrdMarkdownForStudio,
} from '@/lib/mvp-launch/studio/brief';
import type { CreateMvpAppBrief } from '@/lib/mvp-launch/studio/mvp-app-client';

export function buildStudioMvpCreateBrief(input: {
  tenantId: string;
  userId: string;
  homepage: HomepageCopyDraft;
  ingest: Phase71IngestPack;
  ingestUrl: string;
  ingestToken: string;
  /** When set (Reset & restart / force), Studio will not reuse a prior live app. */
  rebuildNonce?: string;
}): { briefHash: string; brief: CreateMvpAppBrief } {
  const briefHash = buildMvpBriefHash({
    homepage: input.homepage,
    ingest: input.ingest,
    rebuildNonce: input.rebuildNonce,
  });
  const brief: CreateMvpAppBrief = {
    launchOsProjectId: `${input.tenantId}:${input.userId}`,
    briefHash,
    title: input.homepage.releaseName,
    pitch:
      input.ingest.wedgeStatement ||
      input.ingest.executiveMemoMarkdown ||
      `MVP for ${input.homepage.releaseName}`,
    tier: 'mvp',
    // Human titles like "MVP v1.0" are slugified + hash-suffixed on Studio create.
    slugHint: input.homepage.releaseName || 'mvp',
    tenantId: input.tenantId,
    founderUserId: input.userId,
    prdMarkdown: buildPrdMarkdownForStudio(input.ingest, input.homepage),
    homepage: {
      sections: input.homepage.sections.map((s) => ({
        id: s.id,
        kind: s.kind,
        headline: s.headline || '',
        body: s.body || '',
        ctaLabel: s.ctaLabel,
        ctaHrefHint: s.ctaHrefHint,
        bullets: s.bullets,
      })),
    },
    features: input.ingest.features.map((f) => ({
      featId: f.featId,
      name: f.name,
      moscow: f.moscow,
      valueSummary: f.valueSummary,
    })),
    journeys: input.ingest.journeys.map((j) => ({
      ujId: j.ujId,
      persona: j.persona,
      ahaOutcome: j.ahaOutcome,
      featIds: j.featIds || [],
    })),
    measurement: {
      ingestUrl: input.ingestUrl,
      ingestToken: input.ingestToken,
      events: ['mvp_page_view', 'mvp_signup', 'mvp_login'],
    },
  };
  return { briefHash, brief };
}

export function isStudioMvpAppMissingError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error || '');
  return /not found/i.test(message) || /\(404\)/.test(message);
}
