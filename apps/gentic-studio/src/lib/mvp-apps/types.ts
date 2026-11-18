import type { PipelineStage } from '@/lib/constants';
import type { CreateMvpAppInput } from './schemas';
import type { FounderMilestone } from './founder-progress';

export type StoredMvpApp = {
  id: string;
  studioProjectId?: string;
  launchOsProjectId: string;
  briefHash: string;
  slug: string;
  title: string;
  pgSchema: string;
  stage: PipelineStage | 'ready';
  status: string;
  dryRun: boolean;
  appUrl?: string;
  githubUrl?: string;
  agentId?: string;
  errorMessage?: string;
  brief: CreateMvpAppInput;
  createdAt: string;
  startedAt: string;
  updatedAt: string;
};

export type MvpAppPublicResource = {
  id: string;
  studioProjectId?: string;
  slug: string;
  title: string;
  pgSchema: string;
  stage: PipelineStage | 'ready';
  status: string;
  dryRun: boolean;
  appUrl?: string;
  githubUrl?: string;
  founderProgress: FounderMilestone[];
  technical?: {
    agentId?: string;
    lastMessage?: string;
  };
};
