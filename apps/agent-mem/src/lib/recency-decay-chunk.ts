import type { MemGraphRepository } from '@repo/lib/gentic/mem';
import { inferRecencyDecayUpdates, type RecencyDecayConfig } from '@repo/lib/gentic/mem';

export async function applyRecencyDecayToNodeIds(opts: {
  repo: MemGraphRepository;
  tenantId: string;
  nodeIds: readonly string[];
  batchSize: number;
  asOfMs: number;
  cfg: RecencyDecayConfig;
}): Promise<{ examinedCount: number; updatedCount: number }> {
  const { repo, tenantId, nodeIds, batchSize, asOfMs, cfg } = opts;
  let examinedCount = 0;
  let updatedCount = 0;

  for (let i = 0; i < nodeIds.length; i += batchSize) {
    const slice = nodeIds.slice(i, i + batchSize);
    const nodes = await Promise.all(slice.map((id) => repo.getNode(tenantId, id)));
    const present = nodes.filter((n): n is NonNullable<typeof n> => n !== null);
    examinedCount += present.length;
    const updates = inferRecencyDecayUpdates(present, asOfMs, cfg);
    for (const u of updates) {
      await repo.upsertNode(u);
      updatedCount += 1;
    }
  }

  return { examinedCount, updatedCount };
}
