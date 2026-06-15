/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/workflow/resolve-workflow-definition
 *
 * Wave 3 (P1X-9b): match natural-language task text to a tenant workflow definition.
 */

import {
  listTenantWorkflowDefinitions,
  type TenantWorkflowDefinition,
} from './workflow-manager-client';

export type ResolveWorkflowResult =
  | { ok: true; definition: TenantWorkflowDefinition }
  | { ok: false; error: string; candidates?: TenantWorkflowDefinition[] };

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function scoreDefinition(taskText: string, def: TenantWorkflowDefinition): number {
  const hay = normalizeToken(`${def.definitionKey} ${def.definitionVersion}`);
  const needles = normalizeToken(taskText).split(/\s+/).filter((t) => t.length > 2);
  if (needles.length === 0) return 0;
  let score = 0;
  for (const needle of needles) {
    if (hay.includes(needle)) score += 1;
  }
  if (normalizeToken(taskText).includes(normalizeToken(def.definitionKey))) {
    score += 3;
  }
  return score;
}

export async function resolveWorkflowDefinitionForTask(
  tenantId: string,
  input: { definitionKey?: string; taskDescription?: string },
): Promise<ResolveWorkflowResult> {
  const definitions = await listTenantWorkflowDefinitions(tenantId);
  if (definitions.length === 0) {
    return { ok: false, error: 'No published tenant workflows are available' };
  }

  const explicitKey = input.definitionKey?.trim();
  if (explicitKey) {
    const matches = definitions.filter((d) => d.definitionKey === explicitKey);
    if (matches.length === 0) {
      return { ok: false, error: `Workflow definition "${explicitKey}" was not found` };
    }
    const published = matches.find((d) => d.status === 'PUBLISHED') ?? matches[0];
    return { ok: true, definition: published };
  }

  const task = input.taskDescription?.trim();
  if (!task) {
    return {
      ok: false,
      error: 'Provide definitionKey or a taskDescription to match a workflow',
      candidates: definitions.slice(0, 5),
    };
  }

  const ranked = definitions
    .map((def) => ({ def, score: scoreDefinition(task, def) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);

  if (ranked.length === 0) {
    return {
      ok: false,
      error: 'Could not match task to any tenant workflow. Specify definitionKey explicitly.',
      candidates: definitions.slice(0, 5),
    };
  }

  const topScore = ranked[0].score;
  const top = ranked.filter((r) => r.score === topScore);
  if (top.length > 1) {
    return {
      ok: false,
      error: 'Multiple workflows match this task. Specify definitionKey explicitly.',
      candidates: top.map((t) => t.def),
    };
  }

  return { ok: true, definition: ranked[0].def };
}
