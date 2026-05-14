import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import type { AskableWmWorkflowClass } from '@repo/database/client';

/** Header carrying the shared secret when registering or starting **SYSTEM**-class workflows (**W12**). */
export const WM_SYSTEM_REGISTRATION_HEADER = 'x-wm-system-registration';

export function getWorkflowManagerSystemDefinitionRegistrationSecret(): string | undefined {
  const s = process.env.WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET?.trim();
  return s && s.length > 0 ? s : undefined;
}

export function timingSafeEqualUtf8(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a, 'utf8');
    const bb = Buffer.from(b, 'utf8');
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

function systemRegistrationHeader(request: NextRequest): string | undefined {
  return request.headers.get(WM_SYSTEM_REGISTRATION_HEADER)?.trim() || undefined;
}

/**
 * When **`WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET`** is set, **`workflowClass: SYSTEM`**
 * definition registration requires a matching **`X-WM-System-Registration`** header. When the secret is unset,
 * legacy behaviour is preserved (Bearer / JWT only).
 */
export function assertSystemWorkflowClassRegistrationAllowed(
  request: NextRequest,
  workflowClass: AskableWmWorkflowClass | 'SYSTEM' | 'TENANT' | undefined,
  correlationId: string,
): NextResponse | null {
  if (workflowClass !== 'SYSTEM') return null;
  const secret = getWorkflowManagerSystemDefinitionRegistrationSecret();
  if (!secret) return null;
  const got = systemRegistrationHeader(request);
  if (!got || !timingSafeEqualUtf8(got, secret)) {
    return NextResponse.json(
      {
        error: 'system_workflow_class_registration_unauthorized',
        detail:
          'SYSTEM workflowClass requires header X-WM-System-Registration matching WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET.',
        correlationId,
      },
      { status: 403, headers: { 'X-Correlation-Id': correlationId } },
    );
  }
  return null;
}

/**
 * When the WM system registration secret is set, starting an instance for a **SYSTEM** definition requires
 * the same header plus a non-empty **`registrationSource`** on the JSON body (caller audit — **W12**).
 */
export function assertSystemInstanceStartAllowed(
  request: NextRequest,
  definitionWorkflowClass: AskableWmWorkflowClass,
  registrationSource: string | undefined,
  correlationId: string,
): NextResponse | null {
  if (definitionWorkflowClass !== 'SYSTEM') return null;
  const secret = getWorkflowManagerSystemDefinitionRegistrationSecret();
  if (!secret) return null;
  const got = systemRegistrationHeader(request);
  if (!got || !timingSafeEqualUtf8(got, secret)) {
    return NextResponse.json(
      {
        error: 'system_instance_start_unauthorized',
        detail:
          'SYSTEM-class definitions require header X-WM-System-Registration matching WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET.',
        correlationId,
      },
      { status: 403, headers: { 'X-Correlation-Id': correlationId } },
    );
  }
  if (!registrationSource?.trim()) {
    return NextResponse.json(
      {
        error: 'registration_source_required',
        detail:
          'registrationSource is required in the JSON body when starting instances for SYSTEM-class definitions (set when WM system registration secret is configured).',
        correlationId,
      },
      { status: 400, headers: { 'X-Correlation-Id': correlationId } },
    );
  }
  return null;
}
