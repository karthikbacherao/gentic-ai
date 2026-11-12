import { projectFactsFromRecord } from '@/lib/workspace-memory/project';
import { appendWorkspaceEvent } from '@/lib/workspace-memory/events';
import type { DossierLocked } from '@/lib/market-research/artifacts/dossier-schema';
import type { Phase3Master } from '@/lib/market-research/artifacts/phase3-master-schema';
import type { PrimaryLogLocked } from '@/lib/market-research/artifacts/primary-log-schema';
import type { ResearchScopeLocked } from '@/lib/market-research/artifacts/scope-schema';
import {
  DOSSIER_ARTIFACT_KEY,
  PHASE3_MASTER_ARTIFACT_KEY,
  PRIMARY_LOG_ARTIFACT_KEY,
  SCOPE_ARTIFACT_KEY,
} from '@/lib/market-research/artifacts/keys';

export async function projectScopeFacts(input: {
  tenantId: string;
  userId: string;
  locked: ResearchScopeLocked;
  status: 'draft' | 'committed';
  sourceVersion?: number;
}) {
  await projectFactsFromRecord({
    tenantId: input.tenantId,
    userId: input.userId,
    status: input.status,
    sourceArtifactKey: SCOPE_ARTIFACT_KEY,
    sourceVersion: input.sourceVersion,
    records: [
      {
        factKey: 'market_research.scope.primary_hypothesis_id',
        namespace: 'market_research',
        value: input.locked.primaryHypothesisId,
      },
      {
        factKey: 'market_research.scope.primary_market_region',
        namespace: 'market_research',
        value: input.locked.primaryMarketRegion,
      },
      {
        factKey: 'market_research.scope.target_acv_usd',
        namespace: 'market_research',
        value: input.locked.targetAcvFloorUsd,
      },
      {
        factKey: 'market_research.scope.venture_archetype',
        namespace: 'market_research',
        value: input.locked.ventureArchetype,
      },
      {
        factKey: 'market_research.scope.geo_source_pack_id',
        namespace: 'market_research',
        value: input.locked.geoSourcePackId,
      },
    ],
  });

  if (input.status === 'committed') {
    await appendWorkspaceEvent({
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: 'artifact_locked',
      payload: { artifactKey: SCOPE_ARTIFACT_KEY, version: input.sourceVersion ?? 1 },
    });
  }
}

export async function projectDossierFacts(input: {
  tenantId: string;
  userId: string;
  locked: DossierLocked;
  status: 'draft' | 'committed';
  sourceVersion?: number;
}) {
  await projectFactsFromRecord({
    tenantId: input.tenantId,
    userId: input.userId,
    status: input.status,
    sourceArtifactKey: DOSSIER_ARTIFACT_KEY,
    sourceVersion: input.sourceVersion,
    records: [
      {
        factKey: 'market_research.dossier.overall_confidence_pct',
        namespace: 'market_research',
        value: input.locked.overallConfidencePct,
      },
      {
        factKey: 'market_research.dossier.macro_baseline_usd',
        namespace: 'market_research',
        value: input.locked.quantitative?.macroSize?.baselineValueUsd ?? null,
      },
      {
        factKey: 'market_research.dossier.macro_cagr_pct',
        namespace: 'market_research',
        value: input.locked.quantitative?.macroSize?.cagrPct ?? null,
      },
      {
        factKey: 'market_research.dossier.total_accounts',
        namespace: 'market_research',
        value: input.locked.quantitative?.accountDemographics?.totalAccounts ?? null,
      },
      {
        factKey: 'market_research.dossier.scope_ref',
        namespace: 'market_research',
        value: input.locked.scopeRef,
      },
    ],
  });

  if (input.status === 'committed') {
    await appendWorkspaceEvent({
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: 'artifact_locked',
      payload: { artifactKey: DOSSIER_ARTIFACT_KEY, version: input.sourceVersion ?? 1 },
    });
  }
}

export async function projectPrimaryLogFacts(input: {
  tenantId: string;
  userId: string;
  locked: PrimaryLogLocked;
  status: 'draft' | 'committed';
  sourceVersion?: number;
}) {
  await projectFactsFromRecord({
    tenantId: input.tenantId,
    userId: input.userId,
    status: input.status,
    sourceArtifactKey: PRIMARY_LOG_ARTIFACT_KEY,
    sourceVersion: input.sourceVersion,
    records: [
      {
        factKey: 'market_research.sufficiency.confidence_before_pct',
        namespace: 'market_research',
        value: input.locked.gate.confidenceBeforePct,
      },
      {
        factKey: 'market_research.sufficiency.confidence_after_pct',
        namespace: 'market_research',
        value: input.locked.gate.confidenceAfterPct,
      },
      {
        factKey: 'market_research.sufficiency.unlocked_sizing',
        namespace: 'market_research',
        value: input.locked.gate.unlockedSizing,
      },
      {
        factKey: 'market_research.sufficiency.task_count',
        namespace: 'market_research',
        value: input.locked.tasks.length,
      },
    ],
  });

  if (input.status === 'committed') {
    await appendWorkspaceEvent({
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: 'artifact_locked',
      payload: { artifactKey: PRIMARY_LOG_ARTIFACT_KEY, version: input.sourceVersion ?? 1 },
    });
  }
}

export async function projectPhase3MasterFacts(input: {
  tenantId: string;
  userId: string;
  locked: Phase3Master;
  status: 'draft' | 'committed';
  sourceVersion?: number;
}) {
  await projectFactsFromRecord({
    tenantId: input.tenantId,
    userId: input.userId,
    status: input.status,
    sourceArtifactKey: PHASE3_MASTER_ARTIFACT_KEY,
    sourceVersion: input.sourceVersion,
    records: [
      {
        factKey: 'market_research.phase3.recommendation',
        namespace: 'market_research',
        value: input.locked.executiveVerdict.stageGate.recommendation,
      },
      {
        factKey: 'market_research.phase3.primary_method',
        namespace: 'market_research',
        value: input.locked.executiveVerdict.stageGate.primaryMethod,
      },
      {
        factKey: 'market_research.phase3.tam_base_usd',
        namespace: 'market_research',
        value: input.locked.displayTable.tam.baseUsd,
      },
      {
        factKey: 'market_research.phase3.sam_base_usd',
        namespace: 'market_research',
        value: input.locked.displayTable.sam.baseUsd,
      },
      {
        factKey: 'market_research.phase3.som_base_usd',
        namespace: 'market_research',
        value: input.locked.displayTable.som.baseUsd,
      },
      {
        factKey: 'market_research.phase3.divergence_triggered',
        namespace: 'market_research',
        value: input.locked.divergence.triggered,
      },
    ],
  });

  if (input.status === 'committed') {
    await appendWorkspaceEvent({
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: 'artifact_locked',
      payload: { artifactKey: PHASE3_MASTER_ARTIFACT_KEY, version: input.sourceVersion ?? 1 },
    });
  }
}
