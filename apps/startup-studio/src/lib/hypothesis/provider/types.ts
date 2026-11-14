import type { FormulationDraft } from '@/lib/hypothesis/artifacts/formulation-schema';
import type {
  BusinessPathwayId,
  HypothesisPathwayId,
} from '@/lib/hypothesis/artifacts/pathways';
import type { LeanCanvasDraft } from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import type { RatAssumption } from '@/lib/hypothesis/artifacts/rat-schema';
import type { Phase4IngestPack } from '@/lib/hypothesis/ingest/phase4-ingest';

export type FormulationGenerateInput = {
  ingest: Phase4IngestPack;
  pathway: HypothesisPathwayId;
};

export type CanvasGenerateInput = {
  ingest: Phase4IngestPack;
  formulation: FormulationDraft;
  pathway: BusinessPathwayId;
};

export type RatExtractInput = {
  ingest: Phase4IngestPack;
  formulation: FormulationDraft;
  canvas: LeanCanvasDraft;
};

export type ProviderResult<T> = {
  data: T;
  providerId: string;
  model: string | null;
};

/**
 * Model-agnostic generation surface for Phase 5.
 * Routes and UI never import a concrete SDK — only this interface.
 */
export interface HypothesisGenerationProvider {
  readonly id: string;
  generateFormulation(input: FormulationGenerateInput): Promise<ProviderResult<FormulationDraft>>;
  generateLeanCanvas(input: CanvasGenerateInput): Promise<ProviderResult<LeanCanvasDraft>>;
  extractRats(input: RatExtractInput): Promise<ProviderResult<RatAssumption[]>>;
}
