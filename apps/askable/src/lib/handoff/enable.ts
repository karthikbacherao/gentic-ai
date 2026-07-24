/**
 * AS-W-2-6-C: Unified handoff enablement (top-level + PreSales transferConfig).
 */

import type { AgentConfig, HandoffConfig, PreSalesConfig } from '@/lib/db/agentConfig';
import type { HandoffTelephonyProvider } from './types';

export type HandoffEnableInput = {
  enableHandoff?: boolean;
  handoffConfig?: HandoffConfig | null;
  preSalesConfig?: PreSalesConfig | null;
};

/** True when handoff tools / post-call transfer should run. */
export function isHandoffEnabled(input: HandoffEnableInput): boolean {
  if (input.enableHandoff === true && (input.handoffConfig?.handoffPhoneNumbers?.length ?? 0) > 0) {
    return true;
  }
  if (input.enableHandoff === true) {
    // Flag on but phones may live only under PreSales transferConfig
    if ((input.preSalesConfig?.transferConfig?.handoffPhoneNumbers?.length ?? 0) > 0) {
      return true;
    }
  }
  const outcomes = input.preSalesConfig?.outcomes;
  if (
    outcomes?.includes('transfer_to_agent') &&
    (input.preSalesConfig?.transferConfig?.handoffPhoneNumbers?.length ?? 0) > 0
  ) {
    return true;
  }
  return false;
}

/** Resolve effective handoffConfig (top-level preferred, else PreSales transferConfig). */
export function resolveHandoffConfig(input: HandoffEnableInput): HandoffConfig | undefined {
  if (!isHandoffEnabled(input)) return undefined;
  if (input.handoffConfig?.handoffPhoneNumbers?.length) {
    return input.handoffConfig;
  }
  const transfer = input.preSalesConfig?.transferConfig;
  if (transfer?.handoffPhoneNumbers?.length) {
    return transfer;
  }
  return input.handoffConfig ?? transfer;
}

export function resolveHandoffConfigFromAgent(agent: AgentConfig): HandoffConfig | undefined {
  return resolveHandoffConfig({
    enableHandoff: agent.enableHandoff,
    handoffConfig: agent.handoffConfig,
    preSalesConfig: agent.preSalesConfig,
  });
}

export function isHandoffEnabledForAgent(agent: AgentConfig): boolean {
  return isHandoffEnabled({
    enableHandoff: agent.enableHandoff,
    handoffConfig: agent.handoffConfig,
    preSalesConfig: agent.preSalesConfig,
  });
}

/**
 * Resolve which provider executes website/widget callbacks.
 * Inbound phone warm transfer always follows the live protocol (Exotel vs Twilio).
 * Default: Twilio (HANDOFF_DEFAULT_PROVIDER or unset → twilio).
 */
export function resolveCallbackTelephonyProvider(
  handoffConfig?: HandoffConfig | null,
): 'exotel' | 'twilio' {
  const configured = handoffConfig?.telephonyProvider;
  if (configured === 'exotel' || configured === 'twilio') {
    return configured;
  }

  const envDefault = (process.env.HANDOFF_DEFAULT_PROVIDER || 'twilio').trim().toLowerCase();
  if (envDefault === 'exotel') {
    if (hasExotelCredentials()) return 'exotel';
    if (hasTwilioCredentials()) return 'twilio';
    return 'exotel';
  }

  // Default path: Twilio
  if (hasTwilioCredentials()) return 'twilio';
  if (hasExotelCredentials()) return 'exotel';
  return 'twilio';
}

export function normalizeTelephonyProvider(
  value: unknown,
): HandoffTelephonyProvider | undefined {
  if (value === 'exotel' || value === 'twilio' || value === 'auto') return value;
  return undefined;
}

function hasTwilioCredentials(): boolean {
  return !!(
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
    process.env.TWILIO_AUTH_TOKEN?.trim() &&
    process.env.TWILIO_FROM_NUMBER?.trim()
  );
}

function hasExotelCredentials(): boolean {
  return !!(
    process.env.EXOTEL_SUBDOMAIN?.trim() &&
    process.env.EXOTEL_ACCOUNT_SID?.trim() &&
    process.env.EXOTEL_API_KEY?.trim() &&
    process.env.EXOTEL_API_TOKEN?.trim() &&
    process.env.EXOTEL_CALLER_ID?.trim()
  );
}
