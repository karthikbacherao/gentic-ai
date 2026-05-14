import { createHash, randomBytes } from 'node:crypto';

/** SHA-256 hex of UTF-8 string (resume token verification). */
export function sha256HexUtf8(s: string): string {
  return createHash('sha256').update(s, 'utf8').digest('hex');
}

/** Opaque URL-safe resume secret; store only `sha256HexUtf8(plain)` durably. */
export function createHitlResumeTokenPlain(): string {
  return randomBytes(24).toString('base64url');
}

export type HitlRequestedTrigger = 'INSTANCE_START' | 'STEP_COMPLETED';

/**
 * Builds **`HITL_REQUESTED`** `payloadJson` plus the **plaintext** resume token (return to operators only once).
 * Persists **`resumeTokenSha256`** and optional **`hitlExpiresAt`** (ISO) when `timeoutSeconds` is set.
 */
export function buildHumanApprovalHitlPayload(args: {
  correlationId?: string;
  triggeredBy: HitlRequestedTrigger;
  completedStepId?: string;
  /** From compiled `human_approval` step; when set, sets `hitlExpiresAt`. */
  timeoutSeconds?: number;
}): { payloadJson: Record<string, unknown>; plainResumeToken: string } {
  const plainResumeToken = createHitlResumeTokenPlain();
  const resumeTokenSha256 = sha256HexUtf8(plainResumeToken);
  const payloadJson: Record<string, unknown> = {
    correlationId: args.correlationId,
    triggeredBy: args.triggeredBy,
    resumeTokenSha256,
  };
  if (args.completedStepId) {
    payloadJson.completedStepId = args.completedStepId;
  }
  if (typeof args.timeoutSeconds === 'number' && args.timeoutSeconds > 0) {
    payloadJson.hitlExpiresAt = new Date(Date.now() + args.timeoutSeconds * 1000).toISOString();
  }
  return { payloadJson, plainResumeToken };
}
