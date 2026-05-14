import prisma from '@repo/database';
import { sha256HexUtf8 } from '@repo/lib/gentic/wm';

export type HitlResumeVerify = 'match' | 'mismatch' | 'no_stored_token';

/**
 * Compares **`resumeToken`** to the latest **`HITL_REQUESTED`** row for the step (SHA-256 only is stored).
 */
export async function verifyHitlResumeTokenForStep(params: {
  tenantId: string;
  instanceId: string;
  stepId: string;
  resumeToken: string;
}): Promise<HitlResumeVerify> {
  const inst = await prisma.askableWmInstance.findFirst({
    where: { id: params.instanceId, tenantId: params.tenantId },
    select: { id: true },
  });
  if (!inst) return 'mismatch';

  const row = await prisma.askableWmTransition.findFirst({
    where: {
      instanceId: params.instanceId,
      stepId: params.stepId,
      type: 'HITL_REQUESTED',
    },
    orderBy: { seq: 'desc' },
  });

  const payload = row?.payloadJson;
  const sha =
    payload && typeof payload === 'object' && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)['resumeTokenSha256']
      : undefined;
  if (typeof sha !== 'string' || sha.length !== 64) {
    return 'no_stored_token';
  }
  const candidate = sha256HexUtf8(params.resumeToken.trim());
  return candidate === sha ? 'match' : 'mismatch';
}
