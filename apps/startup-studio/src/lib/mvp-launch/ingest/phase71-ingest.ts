import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  PHASE71_MASTER_ARTIFACT_KEY,
  STAGE711_ARTIFACT_KEY,
} from '@/lib/mvp/artifacts/keys';
import type {
  FeatureCandidate,
  Phase71Master,
  PrdDraft,
  Stage711BoundaryDraft,
  UserJourney,
} from '@/lib/mvp/artifacts/schemas';

export type Phase71IngestPack = {
  phase71Locked: boolean;
  releaseName: string;
  pathwayId: string;
  prdMarkdown?: string;
  executiveMemoMarkdown?: string;
  features: FeatureCandidate[];
  journeys: UserJourney[];
  activationGoals: string[];
  retentionGoals: string[];
  explicitNonGoals: string[];
  beachheadIcpIds: string[];
  wedgeStatement?: string;
  landingPromiseClaims: Stage711BoundaryDraft['landingPromiseClaims'];
  mustHaveCount: number;
  journeyCount: number;
};

function unwrap<T>(payload: unknown): T | null {
  if (!payload || typeof payload !== 'object') return null;
  const p = payload as { locked?: T; draft?: T };
  if (p.locked) return p.locked;
  if (p.draft) return p.draft;
  return payload as T;
}

export async function loadPhase71Ingest(
  tenantId: string,
  userId: string,
): Promise<Phase71IngestPack> {
  const [phase71, boundary] = await Promise.all([
    getLatestArtifact({
      tenantId,
      userId,
      artifactKey: PHASE71_MASTER_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId,
      userId,
      artifactKey: STAGE711_ARTIFACT_KEY,
    }),
  ]);

  const master = unwrap<Phase71Master & Partial<PrdDraft>>(phase71?.payload);
  const boundaryDraft = unwrap<Stage711BoundaryDraft>(boundary?.payload);

  const features = (master?.features || []) as FeatureCandidate[];
  const journeys = (master?.journeys || []) as UserJourney[];
  const mustHaveCount = features.filter(
    (f) => f.moscow === 'must' && f.targetRelease === 'v1.0',
  ).length;

  return {
    phase71Locked: phase71?.status === 'locked',
    releaseName: master?.releaseName || 'MVP v1.0',
    pathwayId: master?.pathwayId || boundaryDraft?.pathwayId || 'S1',
    prdMarkdown: master?.prdMarkdown,
    executiveMemoMarkdown: master?.executiveMemoMarkdown,
    features,
    journeys,
    activationGoals: master?.activationGoals || [],
    retentionGoals: master?.retentionGoals || [],
    explicitNonGoals: master?.explicitNonGoals || [],
    beachheadIcpIds: master?.beachheadIcpIds || [],
    wedgeStatement: boundaryDraft?.wedgeStatement,
    landingPromiseClaims: boundaryDraft?.landingPromiseClaims || [],
    mustHaveCount,
    journeyCount: journeys.length,
  };
}
