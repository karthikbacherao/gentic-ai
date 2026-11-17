import type {
  CrackCheckScenario,
  FeatureCandidate,
  Phase71Master,
  Stage711BoundaryDraft,
  Stage712CandidatesDraft,
  UserJourney,
} from '@/lib/mvp/artifacts/schemas';
import type { Phase67IngestPack } from '@/lib/mvp/ingest/phase6-ingest';
import type { ScopingPathwayId } from '@/lib/mvp/pathways/types';

export type ProviderResult<T> = { data: T; provider: string };

export type MvpScopingProvider = {
  generateBoundary(input: {
    ingest: Phase67IngestPack;
    pathwayId?: ScopingPathwayId;
  }): Promise<ProviderResult<Stage711BoundaryDraft>>;

  generateCandidates(input: {
    ingest: Phase67IngestPack;
    boundary: Stage711BoundaryDraft;
  }): Promise<
    ProviderResult<Pick<Stage712CandidatesDraft, 'features' | 'journeys' | 'ratCoverage'>>
  >;

  generateCrackChecks(input: {
    features: FeatureCandidate[];
    journeys: UserJourney[];
  }): Promise<ProviderResult<CrackCheckScenario[]>>;

  derivePrdMarkdown(input: {
    boundary: Stage711BoundaryDraft;
    features: FeatureCandidate[];
    journeys: UserJourney[];
    nfr: Phase71Master['nfr'];
    releaseName: string;
  }): Promise<ProviderResult<string>>;
};
