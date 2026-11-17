import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getFact } from '@/lib/workspace-memory/facts';
import {
  PHASE6_MASTER_ARTIFACT_KEY,
  STAGE61_ARTIFACT_KEY,
  STAGE62_ARTIFACT_KEY,
  STAGE63_COPY_ARTIFACT_KEY,
} from '@/lib/pretotyping/artifacts/keys';
import type { Stage61Draft } from '@/lib/pretotyping/artifacts/icp-schemas';
import type { Stage62Draft } from '@/lib/pretotyping/artifacts/landing-experiment-schema';
import type {
  Phase6Master,
  Stage63CopyDraft,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';
import { loadPhase15Ingest, type Phase15IngestPack } from '@/lib/pretotyping/ingest/phase5-ingest';
import type { LandingClaim } from '@/lib/mvp/guardrails/landing-promise';
import type { FounderArchetype } from '@/lib/mvp/guardrails/persona-pushback';

export type Phase67IngestPack = Phase15IngestPack & {
  phase6Locked: boolean;
  phase7GatewayUnlocked: boolean;
  finalIcps: Array<{
    icpId: string;
    segmentLabel: string;
    oneLineStrictDefinition?: string;
    buyingCenterRole?: string;
  }>;
  landingPromiseClaims: LandingClaim[];
  funnelSummary: Phase6Master['funnelSummary'] | [];
  hasCrHighPass: boolean;
  founderArchetype: FounderArchetype;
  anxieties: string[];
};

function unwrapLocked<T>(payload: unknown): T | null {
  if (!payload || typeof payload !== 'object') return null;
  const p = payload as { locked?: T; draft?: T };
  if (p.locked) return p.locked;
  if (p.draft) return p.draft;
  return payload as T;
}

function claimsFromCopy(copy: Stage63CopyDraft | null): LandingClaim[] {
  if (!copy?.pages?.length) return [];
  const claims: LandingClaim[] = [];
  for (const page of copy.pages) {
    if (page.hero?.trim()) {
      claims.push({
        id: `landing:${page.expId}:hero`,
        claim: page.hero.trim(),
        sourceExpId: page.expId,
        sourceCopyField: 'hero',
      });
    }
    for (let i = 0; i < (page.proofBullets || []).length; i += 1) {
      const bullet = page.proofBullets[i]?.trim();
      if (!bullet) continue;
      claims.push({
        id: `landing:${page.expId}:proof:${i}`,
        claim: bullet,
        sourceExpId: page.expId,
        sourceCopyField: `proofBullets[${i}]`,
      });
    }
  }
  return claims;
}

export async function loadPhase67Ingest(
  tenantId: string,
  userId: string,
): Promise<Phase67IngestPack> {
  const [phase15, stage61Art, stage62Art, copyArt, phase6Art, archetypeFact] =
    await Promise.all([
      loadPhase15Ingest(tenantId, userId),
      getLatestArtifact({ tenantId, userId, artifactKey: STAGE61_ARTIFACT_KEY }),
      getLatestArtifact({ tenantId, userId, artifactKey: STAGE62_ARTIFACT_KEY }),
      getLatestArtifact({ tenantId, userId, artifactKey: STAGE63_COPY_ARTIFACT_KEY }),
      getLatestArtifact({ tenantId, userId, artifactKey: PHASE6_MASTER_ARTIFACT_KEY }),
      getFact(tenantId, userId, 'founder.archetype'),
    ]);

  const stage61 =
    stage61Art?.status === 'locked'
      ? unwrapLocked<Stage61Draft>(stage61Art.payload)
      : null;
  const stage62 =
    stage62Art?.status === 'locked'
      ? unwrapLocked<Stage62Draft>(stage62Art.payload)
      : null;
  const copy =
    copyArt?.status === 'locked' || copyArt
      ? unwrapLocked<Stage63CopyDraft>(copyArt?.payload)
      : null;
  const phase6 =
    phase6Art?.status === 'locked'
      ? unwrapLocked<Phase6Master>(phase6Art.payload)
      : null;

  void stage62;

  const finalIcps =
    stage61?.formatB?.map((row) => ({
      icpId: row.icpId,
      segmentLabel: row.segmentSubSegment || row.icpId,
      oneLineStrictDefinition: row.oneLineStrictDefinition,
      buyingCenterRole: row.buyingCenterMapping,
    })) ||
    stage61?.formatA
      ?.filter((r) => r.status === 'SELECTED_FINAL')
      .map((row) => ({
        icpId: row.icpId,
        segmentLabel: row.segmentLabel || row.icpId,
        oneLineStrictDefinition: row.oneLineStrictDefinition,
        buyingCenterRole: row.buyingCenter
          ? `EB: ${row.buyingCenter.economicBuyer}`
          : undefined,
      })) ||
    [];

  const funnelSummary = phase6?.funnelSummary || [];
  const hasCrHighPass = funnelSummary.some((a) => a.verdict === 'pass');

  const archetypeRaw =
    typeof archetypeFact?.value === 'string' ? archetypeFact.value.toLowerCase() : '';
  const founderArchetype: FounderArchetype =
    archetypeRaw === 'technical' ||
    archetypeRaw === 'domain' ||
    archetypeRaw === 'growth' ||
    archetypeRaw === 'serial'
      ? archetypeRaw
      : 'unknown';

  const anxieties = [
    phase15.fourForces?.anxiety,
    ...(phase15.guardrails || []).map((g) => (typeof g === 'string' ? g : String(g))),
  ].filter((x): x is string => Boolean(x && String(x).trim()));

  return {
    ...phase15,
    phase6Locked: Boolean(phase6?.status === 'COMPLETED & LOCKED'),
    phase7GatewayUnlocked: phase6?.phase7Gateway?.status === 'UNLOCKED',
    finalIcps,
    landingPromiseClaims: claimsFromCopy(copy),
    funnelSummary,
    hasCrHighPass,
    founderArchetype,
    anxieties,
  };
}
