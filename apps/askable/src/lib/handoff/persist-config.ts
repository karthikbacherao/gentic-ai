/**
 * Normalize handoff fields for create/update agent APIs.
 */

import { formatPhoneToE164 } from '@/lib/phone';
import { normalizeTelephonyProvider } from './enable';

export function parseAndNormalizeHandoffConfig(
  configuration: Record<string, unknown>,
): {
  enableHandoff?: boolean;
  handoffConfig?: Record<string, unknown>;
} {
  const agentUx =
    configuration.agentUx && typeof configuration.agentUx === 'object'
      ? (configuration.agentUx as Record<string, unknown>)
      : undefined;

  let enableHandoff: boolean | undefined;
  if (typeof configuration.enableHandoff === 'boolean') {
    enableHandoff = configuration.enableHandoff;
  } else if (typeof agentUx?.handoffEnabled === 'boolean') {
    enableHandoff = agentUx.handoffEnabled;
  }

  const raw =
    configuration.handoffConfig && typeof configuration.handoffConfig === 'object'
      ? (configuration.handoffConfig as Record<string, unknown>)
      : undefined;

  if (!raw && enableHandoff === undefined) {
    return {};
  }

  const phonesRaw = Array.isArray(raw?.handoffPhoneNumbers)
    ? (raw!.handoffPhoneNumbers as unknown[])
    : Array.isArray(agentUx?.handoffPhoneNumbers)
      ? (agentUx!.handoffPhoneNumbers as unknown[])
      : undefined;

  const handoffPhoneNumbers = phonesRaw
    ?.filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
    .map((p) => formatPhoneToE164(p.trim()) || p.trim())
    .filter(Boolean);

  const rawQual =
    raw?.qualificationConfig && typeof raw.qualificationConfig === 'object'
      ? (raw.qualificationConfig as Record<string, unknown>)
      : undefined;

  const telephonyProvider = normalizeTelephonyProvider(raw?.telephonyProvider) ?? 'twilio';

  const handoffConfig: Record<string, unknown> = {
    telephonyProvider,
    ...(handoffPhoneNumbers?.length ? { handoffPhoneNumbers } : {}),
    ...(rawQual
      ? {
          qualificationConfig: {
            guidelines: typeof rawQual.guidelines === 'string' ? rawQual.guidelines : undefined,
            questions: Array.isArray(rawQual.questions)
              ? rawQual.questions.filter((q: unknown) => typeof q === 'string')
              : undefined,
            minAnswers: typeof rawQual.minAnswers === 'number' ? rawQual.minAnswers : undefined,
          },
        }
      : {}),
  };

  // If enabling without phones, still persist flag (UI may add phones later).
  if (enableHandoff === true && !handoffPhoneNumbers?.length) {
    return { enableHandoff: true, handoffConfig };
  }

  if (enableHandoff === false) {
    return { enableHandoff: false, handoffConfig: { telephonyProvider: 'twilio' } };
  }

  if (enableHandoff === true || handoffPhoneNumbers?.length) {
    return {
      enableHandoff: enableHandoff ?? true,
      handoffConfig,
    };
  }

  return raw ? { handoffConfig } : {};
}
