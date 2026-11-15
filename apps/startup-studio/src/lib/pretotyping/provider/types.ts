import type {
  FinalIcpHypothesis,
  IcpFormatARow,
  IcpFormatBRow,
  Stage61Draft,
} from '@/lib/pretotyping/artifacts/icp-schemas';
import type { LandingExperimentRow } from '@/lib/pretotyping/artifacts/landing-experiment-schema';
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
};
