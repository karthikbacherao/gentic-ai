import { getFacts } from './facts';
import type { ContextPack } from './types';

/** Default namespaces loaded for a consumer stage. */
const STAGE_NAMESPACES: Record<string, string[]> = {
  founder_fit: ['profile', 'network', 'tech', 'agent', 'mindset', 'capability', 'fmf', 'guardrail', 'gate'],
  ideation: ['fmf', 'gate', 'guardrail', 'profile'],
  validation: ['fmf', 'gate', 'guardrail', 'profile', 'capability'],
  hypothesis: ['fmf', 'gate', 'guardrail', 'profile'],
  pretotyping: ['fmf', 'gate', 'guardrail'],
  mvp: ['fmf', 'gate', 'guardrail', 'agent'],
};

export async function buildContextPack(input: {
  tenantId: string;
  userId: string;
  stageId: string;
  namespaces?: string[];
  factKeys?: string[];
}): Promise<ContextPack> {
  const namespaces = input.namespaces ?? STAGE_NAMESPACES[input.stageId] ?? ['profile', 'fmf', 'gate'];
  const facts = await getFacts({
    tenantId: input.tenantId,
    userId: input.userId,
    namespaces: input.factKeys?.length ? undefined : namespaces,
    factKeys: input.factKeys,
    status: 'committed',
  });

  return {
    tenantId: input.tenantId,
    userId: input.userId,
    stageId: input.stageId,
    facts,
  };
}
