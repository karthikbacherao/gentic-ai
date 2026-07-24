import { resolveCallbackTelephonyProvider } from '../enable';
import type { HandoffConfig } from '@/lib/db/agentConfig';
import type { HandoffTelephonyAdapter } from '../types';
import { exotelHandoffAdapter } from './exotel';
import { twilioHandoffAdapter } from './twilio';

export function getHandoffAdapterForCallback(
  handoffConfig?: HandoffConfig | null,
): HandoffTelephonyAdapter {
  const provider = resolveCallbackTelephonyProvider(handoffConfig);
  return provider === 'exotel' ? exotelHandoffAdapter : twilioHandoffAdapter;
}

export function getTwilioHandoffAdapter(): HandoffTelephonyAdapter {
  return twilioHandoffAdapter;
}

export { exotelHandoffAdapter, twilioHandoffAdapter };
