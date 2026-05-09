import { isHiddenByRetrievalSuppression } from '@repo/lib/gentic/mem';
import { z } from 'zod';
import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { getMemRuntime } from '@/lib/mem-runtime';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { getRedis } from '@/lib/redis';
import { loadLastSweepRun, loadSweepProgress } from '@/lib/sweep-checkpoint-redis';
import { getWorkflowManagerMemoryDefinitionRegistrationStatus } from '@/lib/workflow-manager-client';

const qSchema = z.object({
  userId: z.string().min(1),
  spaceName: z.string().min(1).default('session:short-term'),
  limit: z.coerce.number().int().min(10).max(1000).default(250),
  nodeType: z.string().min(1).optional(),
  tag: z.string().min(1).optional(),
  fromIso: z.string().datetime().optional(),
  toIso: z.string().datetime().optional(),
  format: z.enum(['json', 'csv']).default('json'),
});

type SuppressionAuditRow = {
  nodeId: string;
  nodeType: string;
  updatedAt: string;
  suppressionScore: number;
  suppressUntil?: string;
  tags: string[];
  preview: string;
};

function previewText(text: string): string {
  const t = text.trim();
  if (!t) return '';
  return t.length <= 120 ? t : `${t.slice(0, 119)}…`;
}

function csvEscape(v: string): string {
  if (!v.includes(',') && !v.includes('"') && !v.includes('\n')) return v;
  return `"${v.replace(/"/g, '""')}"`;
}

function suppressionRowsToCsv(rows: SuppressionAuditRow[]): string {
  const header = ['nodeId', 'nodeType', 'updatedAt', 'suppressionScore', 'suppressUntil', 'tags', 'preview'];
  const body = rows.map((r) =>
    [
      r.nodeId,
      r.nodeType,
      r.updatedAt,
      String(r.suppressionScore),
      r.suppressUntil ?? '',
      r.tags.join('|'),
      r.preview,
    ]
      .map((x) => csvEscape(x))
      .join(','),
  );
  return [header.join(','), ...body].join('\n');
}

export async function GET(request: Request): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.READ]);
  if (forbidden) return forbidden;

  const url = new URL(request.url);
  const parsed = qSchema.safeParse({
    userId: url.searchParams.get('userId')?.trim(),
    spaceName: url.searchParams.get('spaceName')?.trim() || 'session:short-term',
    limit: url.searchParams.get('limit') ?? 250,
    nodeType: url.searchParams.get('nodeType')?.trim() || undefined,
    tag: url.searchParams.get('tag')?.trim() || undefined,
    fromIso: url.searchParams.get('fromIso')?.trim() || undefined,
    toIso: url.searchParams.get('toIso')?.trim() || undefined,
    format: url.searchParams.get('format')?.trim() || 'json',
  });
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { userId, spaceName, limit, nodeType, tag, fromIso, toIso, format } = parsed.data;
  const { repo } = getMemRuntime();
  const [nodes, progress, last] = await Promise.all([
    repo.listNodesInSpace(
      {
        tenantId: auth.tenantId,
        userId,
        spaceName,
      },
      { limit },
    ),
    loadSweepProgress(getRedis(), auth.tenantId, userId),
    loadLastSweepRun(getRedis(), auth.tenantId, userId),
  ]);

  const fromMs = fromIso ? Date.parse(fromIso) : null;
  const toMs = toIso ? Date.parse(toIso) : null;
  const filtered = nodes.filter((n) => {
    if (nodeType && n.nodeType !== nodeType) return false;
    if (tag && !n.tags.includes(tag)) return false;
    if (fromMs !== null && Date.parse(n.updatedAt) < fromMs) return false;
    if (toMs !== null && Date.parse(n.updatedAt) > toMs) return false;
    return true;
  });

  const nowMs = Date.now();
  const suppressed: SuppressionAuditRow[] = filtered
    .filter((n) => isHiddenByRetrievalSuppression(n, nowMs))
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
    .slice(0, 50)
    .map((n) => ({
      nodeId: n.id,
      nodeType: n.nodeType,
      updatedAt: n.updatedAt,
      suppressionScore: n.scores.suppression,
      ...(n.policy.suppressUntil ? { suppressUntil: n.policy.suppressUntil } : {}),
      tags: n.tags,
      preview: previewText(n.content.text ?? n.content.summary ?? ''),
    }));

  const nodeTypeCounts: Record<string, number> = {};
  const tagCounts: Record<string, number> = {};
  for (const n of filtered) {
  if (format === 'csv') {
    const csv = suppressionRowsToCsv(suppressed);
    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="suppression-audit.csv"',
      },
    });
  }

    nodeTypeCounts[n.nodeType] = (nodeTypeCounts[n.nodeType] ?? 0) + 1;
    for (const t of n.tags) tagCounts[t] = (tagCounts[t] ?? 0) + 1;
  }

  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([tag, count]) => ({ tag, count }));

  const lagMs =
    progress && Number.isFinite(Date.parse(progress.updatedAtIso))
      ? Math.max(0, nowMs - Date.parse(progress.updatedAtIso))
      : null;
  const remaining =
    progress?.cappedToMaxNodes && Number.isFinite(progress.offset)
      ? Math.max(0, progress.cappedToMaxNodes - progress.offset)
      : null;

  const wm = getWorkflowManagerMemoryDefinitionRegistrationStatus();
  const workflow = {
    workflowWebhookConfigured: !!process.env.AGENT_MEM_WORKFLOW_WEBHOOK_URL?.trim(),
    workflowRuntimeConfigured: !!process.env.AGENT_MEM_WORKFLOW_RUNTIME_BASE_URL?.trim(),
    workflowManager: wm,
  };

  return Response.json({
    tenantId: auth.tenantId,
    scope: {
      userId,
      spaceName,
      scannedNodes: filtered.length,
      scanLimit: limit,
      filters: {
        nodeType: nodeType ?? null,
        tag: tag ?? null,
        fromIso: fromIso ?? null,
        toIso: toIso ?? null,
      },
    },
    queue: {
      backlogActive: !!progress,
      lagMs,
      estimatedRemainingNodes: remaining,
      progress,
      lastCompleted: last,
    },
    suppressionAudit: {
      suppressedCount: suppressed.length,
      rows: suppressed,
    },
    events: {
      nodeTypeCounts,
      topTags,
      sampledMutations: filtered
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
        .slice(0, 20)
        .map((n) => ({
          nodeId: n.id,
          nodeType: n.nodeType,
          updatedAt: n.updatedAt,
          suppressionScore: n.scores.suppression,
          reinforcement: n.scores.reinforcement,
        })),
    },
    workflow,
  });
}

