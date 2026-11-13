import { NextRequest, NextResponse } from 'next/server';
import { prereqJson, requireValidationUnlocked } from '@/lib/problem-validation/prerequisites';
import {
  PROBLEM_VALIDATION_RESET_SCOPES,
  resetProblemValidation,
  type ProblemValidationResetScope,
} from '@/lib/problem-validation/reset';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function parseScope(value: unknown): ProblemValidationResetScope {
  if (
    typeof value === 'string' &&
    (PROBLEM_VALIDATION_RESET_SCOPES as readonly string[]).includes(value)
  ) {
    return value as ProblemValidationResetScope;
  }
  return 'all';
}

/**
 * Clear Problem Validation drafts/locks from a scope forward.
 * Body: `{ "scope": "all" | "icp" | "playbook" | "board" | "synthesis" }`
 */
export async function POST(request: NextRequest) {
  const gate = await requireValidationUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const scope = parseScope(
    typeof body === 'object' && body && 'scope' in body
      ? (body as { scope?: unknown }).scope
      : undefined,
  );

  const result = await resetProblemValidation({
    tenantId: user.tenantId,
    userId: user.userId,
    scope,
  });

  return NextResponse.json({
    ok: true,
    ...result,
    message:
      scope === 'all'
        ? 'Problem Validation cleared. Start again from ICP personas.'
        : `Cleared from ${scope} forward. Regenerate that step to continue.`,
  });
}
