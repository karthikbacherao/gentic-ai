import type {
  FinalIcpHypothesis,
  IcpFormatARow,
  IcpFormatBRow,
  Stage61Draft,
} from '@/lib/pretotyping/artifacts/icp-schemas';
import type {
  LandingExperimentRow,
  Stage62Draft,
} from '@/lib/pretotyping/artifacts/landing-experiment-schema';
import type { LandingCopyPage } from '@/lib/pretotyping/artifacts/painted-door-schemas';
import type { Phase15IngestPack } from '@/lib/pretotyping/ingest/phase5-ingest';

export type ProviderResult<T> = { data: T; provider: string };

export type PretotypingGenerationProvider = {
  generateFormatA(input: {
    ingest: Phase15IngestPack;
  }): Promise<ProviderResult<IcpFormatARow[]>>;
  generateHypotheses(input: {
    ingest: Phase15IngestPack;
    finalists: IcpFormatBRow[];
  }): Promise<ProviderResult<FinalIcpHypothesis[]>>;
  generateExperimentPlaybook(input: {
    ingest: Phase15IngestPack;
    stage61: Stage61Draft;
  }): Promise<ProviderResult<LandingExperimentRow[]>>;
  generateLandingCopy(input: {
    ingest: Phase15IngestPack;
    stage61: Stage61Draft;
    stage62: Stage62Draft;
  }): Promise<ProviderResult<LandingCopyPage[]>>;
};
